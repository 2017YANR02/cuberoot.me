use tauri::{
    menu::{Menu, MenuItem, PredefinedMenuItem, Submenu},
    AppHandle,
};

// Keep standard application menus on macOS and use project commands on Windows.
#[tauri::command]
pub fn configure_navigation_menu(
    app: AppHandle,
    language: String,
    assistant_enabled: bool,
) -> Result<(), String> {
    install(&app, language == "zh", assistant_enabled).map_err(|error| error.to_string())
}

fn install(app: &AppHandle, chinese: bool, assistant_enabled: bool) -> tauri::Result<()> {
    #[cfg(target_os = "windows")]
    let menu = Menu::new(app)?;
    #[cfg(not(target_os = "windows"))]
    let menu = Menu::default(app)?;
    let title = if chinese { "显示" } else { "View" };
    let existing = menu.items()?.into_iter().find_map(|item| {
        let sub = item.as_submenu()?;
        (sub.text().ok()?.as_str() == "View").then(|| sub.clone())
    });
    let view = match existing {
        Some(view) => {
            view.set_text(title)?;
            view.append(&PredefinedMenuItem::separator(app)?)?;
            view
        }
        None => {
            let view = Submenu::new(app, title, true)?;
            #[cfg(target_os = "windows")]
            menu.append(&view)?;
            #[cfg(not(target_os = "windows"))]
            menu.insert(&view, 2)?;
            view
        }
    };
    for (id, zh, en, shortcut) in commands(assistant_enabled) {
        if id == "back" {
            view.append(&PredefinedMenuItem::separator(app)?)?;
        }
        let item = MenuItem::with_id(
            app,
            format!("nav-{id}"),
            if chinese { zh } else { en },
            true,
            Some(shortcut),
        )?;
        view.append(&item)?;
    }
    #[cfg(all(target_os = "macos", not(feature = "mac-app-store")))]
    if unsafe { crate::cuberoot_trackpad_available() } {
        view.append(&PredefinedMenuItem::separator(app)?)?;
        let title = if chinese {
            "触控板…"
        } else {
            "Trackpad…"
        };
        view.append(&MenuItem::with_id(
            app,
            "trackpad",
            title,
            true,
            None::<&str>,
        )?)?;
    }
    app.set_menu(menu)?;
    // Windows retains the command accelerators while the menu bar is hidden.
    #[cfg(target_os = "windows")]
    app.hide_menu()?;
    Ok(())
}

type Command = (&'static str, &'static str, &'static str, &'static str);

fn commands(assistant_enabled: bool) -> impl Iterator<Item = Command> {
    let back = if cfg!(target_os = "macos") {
        "Cmd+BracketLeft"
    } else {
        "Alt+ArrowLeft"
    };
    [
        ("timer", "计时", "Timer", "CmdOrCtrl+1"),
        ("tools", "工具", "Tools", "CmdOrCtrl+2"),
        ("chat", "助手", "Assistant", "CmdOrCtrl+3"),
        ("competition", "赛事", "Competitions", "CmdOrCtrl+4"),
        ("account", "我的", "Account", "CmdOrCtrl+5"),
        ("back", "返回上一页", "Go Back", back),
        (
            "refresh",
            "刷新当前页面",
            "Reload Current Page",
            "CmdOrCtrl+R",
        ),
        ("search", "搜索工具", "Search Tools", "CmdOrCtrl+K"),
    ]
    .into_iter()
    .filter(move |(id, ..)| assistant_enabled || *id != "chat")
}

#[test]
fn restricted_menu_omits_assistant_and_its_accelerator() {
    assert!(commands(true).any(|(id, _, _, key)| id == "chat" && key == "CmdOrCtrl+3"));
    assert!(!commands(false).any(|(id, _, _, key)| id == "chat" || key == "CmdOrCtrl+3"));
    assert!(commands(false).any(|(id, _, _, key)| id == "competition" && key == "CmdOrCtrl+4"));
}
