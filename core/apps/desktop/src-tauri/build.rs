use std::{env, path::PathBuf, process::Command};

fn xcrun(args: &[&str]) -> String {
    let result = Command::new("xcrun").args(args).output().expect("xcrun is required");
    assert!(result.status.success(), "xcrun failed: {}", String::from_utf8_lossy(&result.stderr));
    String::from_utf8(result.stdout).expect("xcrun output").trim().to_owned()
}

fn build_mac_swift(name: &str, module: &str, files: &[&str], flags: &[&str]) {
    let swiftc = PathBuf::from(xcrun(&["--find", "swiftc"]));
    let sdk = xcrun(&["--sdk", "macosx", "--show-sdk-path"]);
    let arch = match env::var("CARGO_CFG_TARGET_ARCH").as_deref() {
        Ok("aarch64") => "arm64",
        Ok("x86_64") => "x86_64",
        _ => panic!("Unsupported macOS architecture"),
    };
    let minimum = env::var("MACOSX_DEPLOYMENT_TARGET").unwrap_or_else(|_| "10.13".into());
    let object = PathBuf::from(env::var_os("OUT_DIR").unwrap()).join(format!("{name}.o"));
    let status = Command::new(&swiftc)
        .args(["-sdk", &sdk, "-target", &format!("{arch}-apple-macos{minimum}"),
            "-parse-as-library", "-emit-object", "-O", "-whole-module-optimization",
            "-module-name", module])
        .args(flags)
        .args(files)
        .arg("-o")
        .arg(&object)
        .status().expect("Swift compiler is required");
    assert!(status.success(), "{name} Swift bridge did not compile");

    cc::Build::new().object(object).compile(&format!("cuberoot_{name}"));
    let swift_runtime = swiftc.parent().unwrap().join("../lib/swift/macosx");
    println!("cargo:rustc-link-search=native={}", swift_runtime.display());
    println!("cargo:rustc-link-lib=framework=Security");
    println!("cargo:rustc-link-arg=-Wl,-rpath,/usr/lib/swift");
    println!("cargo:rustc-link-arg=-Wl,-weak-lswiftCore,-weak-lswiftFoundation");
    println!("cargo:rerun-if-env-changed=MACOSX_DEPLOYMENT_TARGET");
    for file in files {
        println!("cargo:rerun-if-changed={file}");
    }
}

fn build_trackpad() {
    // Only include the paired local receiver. The Dev multi-host router and
    // its USB launcher never ship with the consumer desktop build.
    build_mac_swift("trackpad", "CubeRootTrackpad", &[
        "src/trackpad_receiver.swift",
        "../../../scripts/workspace-routing/TrackpadChannel.swift",
        "../../../scripts/workspace-routing/TrackpadPairing.swift",
        "../../../scripts/workspace-routing/TrackpadResumer.swift",
        "../../../scripts/workspace-routing/TrackpadHost.swift",
        "../../../scripts/workspace-routing/RouteText.swift",
    ], &["-D", "CUBEROOT_RECEIVER"]);
    println!("cargo:rustc-link-lib=framework=Carbon");
    println!("cargo:rustc-link-lib=framework=CoreImage");
    println!("cargo:rustc-link-lib=framework=ApplicationServices");
    for framework in ["CryptoKit", "SwiftUI", "Combine", "Network"] {
        println!("cargo:rustc-link-arg=-Wl,-weak_framework,{framework}");
    }
}

// Generate matching Windows and App SDK projections. MSIX declares the
// framework dependency; the Rust host links the native registration code.
fn build_windows_push() {
    let metadata = PathBuf::from(env::var_os("WINDOWS_APP_SDK_METADATA")
        .expect("Set WINDOWS_APP_SDK_METADATA to the Windows App SDK 1.8 Foundation metadata directory"));
    let projection = PathBuf::from(env::var_os("OUT_DIR").unwrap()).join("push_projection");
    std::fs::create_dir_all(&projection).expect("Cannot create push headers directory");
    let cppwinrt = env::var_os("CPPWINRT_EXE").unwrap_or_else(|| "cppwinrt.exe".into());
    let status = Command::new(cppwinrt)
        .args(["-input", "sdk", "-input"]).arg(metadata.join("Microsoft.Windows.PushNotifications.winmd"))
        .arg("-output").arg(&projection).status()
        .expect("Install C++/WinRT from the Windows SDK or set CPPWINRT_EXE");
    assert!(status.success(), "Windows App SDK notification projection failed");
    cc::Build::new().cpp(true).std("c++17").flag("/EHsc").flag("/bigobj")
        .include(projection).file("wns/push.cpp").compile("cuberoot_wns");
    println!("cargo:rustc-link-lib=windowsapp");
    println!("cargo:rustc-cfg=desktop_wns");
    println!("cargo:rustc-env=CUBEROOT_WNS_REMOTE_ID={}", env::var("WINDOWS_PUSH_REMOTE_ID").unwrap());
}

fn main() {
    println!("cargo:rustc-check-cfg=cfg(desktop_wns)");
    for key in ["WINDOWS_PUSH_APP_ID", "WINDOWS_PUSH_REMOTE_ID", "WINDOWS_APP_SDK_METADATA", "CPPWINRT_EXE"] {
        println!("cargo:rerun-if-env-changed={key}");
    }
    println!("cargo:rerun-if-changed=wns/push.cpp");
    if env::var("CARGO_CFG_TARGET_OS").as_deref() == Ok("windows")
        && env::var_os("CARGO_FEATURE_MICROSOFT_STORE").is_some()
        && env::var("WINDOWS_PUSH_REMOTE_ID").is_ok_and(|id| !id.is_empty()) {
        build_windows_push();
    }
    if std::env::var("CARGO_CFG_TARGET_OS").as_deref() == Ok("macos") {
        // ThinLTO leaves Objective-C availability checks to the Clang runtime.
        let runtime = xcrun(&["--sdk", "macosx", "clang", "-print-resource-dir"]);
        println!("cargo:rustc-link-arg-bin=cuberoot-desktop={runtime}/lib/darwin/libclang_rt.osx.a");
        cc::Build::new()
            .file("src/ble_address.m")
            .file("src/native_print.m")
            .file("src/inbox_push.m")
            .file("src/web_link.m")
            .file("src/auth_session.m")
            .file("../../../packages/app-ui/apple/HomeToolbar.m")
            .file("../../../packages/app-ui/apple/HomeMenu.m")
            .file("src/primary_navigation.m")
            .file("src/tools_search.m")
            .file("src/screen_awake.m")
            .file("src/window_appearance.m")
            .flag("-fobjc-arc")
            .compile("cuberoot_ble_address");
        println!("cargo:rustc-link-lib=framework=CoreBluetooth");
        println!("cargo:rustc-link-lib=framework=Foundation");
        println!("cargo:rustc-link-lib=framework=AppKit");
        println!("cargo:rustc-link-arg=-Wl,-weak_framework,AuthenticationServices");
        println!("cargo:rustc-link-arg=-Wl,-weak_framework,UserNotifications");
        println!("cargo:rustc-link-lib=framework=Security");
        println!("cargo:rerun-if-changed=src/inbox_push.m");
        println!("cargo:rustc-link-lib=framework=WebKit");
        println!("cargo:rustc-link-lib=framework=IOKit");
        println!("cargo:rerun-if-changed=src/screen_awake.m");
        println!("cargo:rerun-if-changed=src/native_print.m");
        println!("cargo:rerun-if-changed=src/web_link.m");
        println!("cargo:rerun-if-changed=src/auth_session.m");
        println!("cargo:rerun-if-changed=../../../packages/app-ui/apple");
        println!("cargo:rerun-if-changed=src/primary_navigation.m");
        build_mac_swift("timer_controls", "CubeRootTimerControls", &["src/timer_controls.swift"], &[]);
        println!("cargo:rerun-if-changed=src/tools_search.m");
        println!("cargo:rerun-if-changed=src/ble_address.m");
        println!("cargo:rerun-if-changed=src/window_appearance.m");
        if env::var_os("CARGO_FEATURE_MAC_APP_STORE").is_some() {
            build_mac_swift("apple_membership", "CubeRootAppleMembership", &["src/apple_membership.swift"], &[]);
            println!("cargo:rustc-link-lib=framework=StoreKit");
        } else {
            build_trackpad();
        }
    }
    tauri_build::build()
}
