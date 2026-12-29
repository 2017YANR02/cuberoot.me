import Capacitor
import SwiftUI
import UIKit

@available(iOS 16.4, *)
@objc(PrimaryNavigationPlugin)
final class PrimaryNavigationPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "PrimaryNavigationPlugin"
    let jsName = "PrimaryNavigation"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "setNavigation", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "findOnPage", returnType: CAPPluginReturnPromise)
    ]
    private var overlay: UIHostingController<NavigationCapsule>?
    private var systemCapsule: SystemNavigationCapsule?
    private var searchOverlay: UIHostingController<NavigationSearchButton>?
    private var standardTabs: UITabBarController?
    private let model = NavigationCapsule.Model()

    private var avatarURL: URL?
    private var avatarTask: Task<Void, Never>?

    @MainActor
    private func updateAvatar(_ value: String?) {
        let url = value.flatMap { URL(string: $0) }
        let next = url?.scheme?.lowercased() == "https" ? url : nil
        guard avatarURL != next else { return }
        avatarURL = next
        avatarTask?.cancel()
        model.avatar = nil
        systemCapsule?.setAvatar(nil)
        guard let next else { return }
        avatarTask = Task {
            guard let (data, response) = try? await URLSession.shared.data(from: next),
                  let http = response as? HTTPURLResponse, (200..<300).contains(http.statusCode),
                  !Task.isCancelled, self.avatarURL == next, let image = UIImage(data: data),
                  image.size.width > 0, image.size.height > 0 else { return }
            let diameter = UIImage(named: "ToolsNavigation")?.size.height ?? 24
            let size = CGSize(width: diameter, height: diameter)
            let scale = size.width / min(image.size.width, image.size.height)
            let width = image.size.width * scale, height = image.size.height * scale
            let thumbnail = UIGraphicsImageRenderer(size: size).image { _ in
                UIBezierPath(ovalIn: CGRect(origin: .zero, size: size)).addClip()
                image.draw(in: CGRect(x: (size.width - width) / 2, y: (size.height - height) / 2,
                                      width: width, height: height))
            }.withRenderingMode(.alwaysOriginal)
            self.model.avatar = thumbnail
            self.systemCapsule?.setAvatar(thumbnail)
            if #available(iOS 26, *) { (self.standardTabs as? StandardNavigationTabs)?.updateAvatar(thumbnail) }
        }
    }

    @objc func findOnPage(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let webView = self.bridge?.webView, let query = call.getString("query"),
                  !query.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else {
                call.reject("Missing page or search text")
                return
            }
            webView.isFindInteractionEnabled = true
            guard let find = webView.findInteraction else {
                call.reject("Page search unavailable")
                return
            }
            if #available(iOS 26, *) {
                (self.standardTabs as? StandardNavigationTabs)?.endSearch()
            }
            DispatchQueue.main.async {
                webView.becomeFirstResponder()
                find.searchText = query
                find.presentFindNavigator(showingReplace: false)
                call.resolve()
            }
        }
    }

    @objc func setNavigation(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let parent = self.bridge?.viewController, let webView = self.bridge?.webView else {
                call.resolve(["rendered": false])
                return
            }
            guard let state = call.getObject("state"),
                  let frame = state["frame"] as? [String: Double],
                  let x = frame["x"], let y = frame["y"],
                  let width = frame["width"], let height = frame["height"],
                  [x, y, width, height].allSatisfy(\.isFinite), width > 0, height > 0,
                  let rawItems = state["items"] as? [[String: Any]],
                  let selected = state["selected"] as? String else {
                self.overlay?.view.isHidden = true
                self.systemCapsule?.isHidden = true
                self.searchOverlay?.view.isHidden = true
                self.hideStandardTabs()
                call.resolve(["rendered": false])
                return
            }
            let items = rawItems.compactMap(NavigationCapsule.Item.init)
            guard items.count == 5, Set(items.map(\.id)).count == items.count,
                  items.contains(where: { $0.id == selected }) else {
                self.overlay?.view.isHidden = true
                self.systemCapsule?.isHidden = true
                self.searchOverlay?.view.isHidden = true
                self.hideStandardTabs()
                call.resolve(["rendered": false])
                return
            }

            let style: UIUserInterfaceStyle = state["dark"] as? Bool == true ? .dark : .light
            let vertical = state["vertical"] as? Bool == true
            let presentation = state["presentation"] as? String
            let wasVertical = self.model.state.vertical
            self.model.state = .init(items: items, selected: selected, vertical: vertical)
            self.updateAvatar(state["accountAvatar"] as? String)
            let target = webView.convert(CGRect(x: x, y: y, width: width, height: height), to: parent.view)
            var searchGeometry: (frame: CGRect, label: String, expanded: Bool)?
            if let search = state["search"] as? [String: Any],
               let frame = search["frame"] as? [String: Double],
               let x = frame["x"], let y = frame["y"],
               let width = frame["width"], let height = frame["height"],
               let label = search["label"] as? String,
               [x, y, width, height].allSatisfy(\.isFinite), width > 0, height > 0 {
                searchGeometry = (webView.convert(CGRect(x: x, y: y, width: width, height: height), to: parent.view),
                                  label, search["expanded"] as? Bool == true)
            }
            // A half-folded Duo constrains the web pane to one side of the hinge. UIKit's
            // bottom tabs are laid out against the full window, so use the authoritative
            // pane flag from HostViewportLayout rather than inferring from shifted X offsets.
            let paneConstrained = state["constrainedPane"] as? Bool == true
            if #available(iOS 26, *), !vertical, !paneConstrained {
                let controller: StandardNavigationTabs
                if let existing = self.standardTabs as? StandardNavigationTabs {
                    controller = existing
                } else {
                    controller = StandardNavigationTabs()
                    controller.onSelect = { [weak self] id in self?.notifyListeners("select", data: ["id": id]) }
                    controller.onSearch = { [weak self] query in
                        self?.notifyListeners("searchInput", data: ["active": query != nil, "query": query ?? ""])
                    }
                    parent.addChild(controller)
                    controller.host.translatesAutoresizingMaskIntoConstraints = false
                    controller.host.clipsToBounds = true
                    parent.view.addSubview(controller.host)
                    // Only the bottom controls belong to UIKit. The host rests on the bottom edge so
                    // keyboards of web inputs (Chat composer, forms) never lift the tab bar. Only the
                    // native search follows the keyboard (see syncKeyboardAvoidance).
                    let keyboard = parent.view.keyboardLayoutGuide
                    // The tab controller already accounts for the home indicator.
                    keyboard.usesBottomSafeArea = false
                    controller.restingBottom = controller.host.bottomAnchor.constraint(equalTo: parent.view.bottomAnchor)
                    controller.keyboardBottom = controller.host.bottomAnchor.constraint(equalTo: keyboard.topAnchor)
                    NSLayoutConstraint.activate([
                        controller.host.leadingAnchor.constraint(equalTo: parent.view.leadingAnchor),
                        controller.host.trailingAnchor.constraint(equalTo: parent.view.trailingAnchor),
                        controller.hostHeight
                    ])
                    controller.syncKeyboardAvoidance()
                    controller.view.frame = controller.host.bounds
                    controller.host.content = controller.view
                    controller.host.addSubview(controller.view)
                    controller.didMove(toParent: parent)
                    self.standardTabs = controller
                }
                controller.overrideUserInterfaceStyle = style
                self.applyPresentation(presentation, to: controller.host)
                if presentation == "covered" { controller.endSearch() }
                // Allow 8 extra points per destination in the compact, icon-only layout.
                let capsuleWidth = target.width + CGFloat(items.count) * 8
                let searchWidth = searchGeometry.map { $0.frame.width + 8 } ?? 0
                controller.host.compactWidth = capsuleWidth + searchWidth + 32
                // Leave room for UIKit's outer padding around the floating controls.
                controller.hostHeight.constant = max(target.height, searchGeometry?.frame.height ?? 0,
                                                     controller.tabBar.sizeThatFits(parent.view.bounds.size).height) + 16
                controller.apply(items, selected: selected, avatar: self.model.avatar,
                                 searchLabel: searchGeometry?.label, expanded: searchGeometry?.expanded == true)
                self.systemCapsule?.isHidden = true
                self.overlay?.view.isHidden = true
                self.searchOverlay?.view.isHidden = true
                call.resolve(["rendered": true, "standardTabs": true])
                return
            }
            let capsule: UIView
            if #available(iOS 26, *) {
                let control = self.systemCapsule ?? self.installSystemCapsule(in: parent)
                self.overlay?.view.isHidden = true
                control.setAvatar(self.model.avatar)
                control.overrideUserInterfaceStyle = style
                control.apply(items: items, selected: selected, vertical: vertical)
                capsule = control
            } else {
                let overlay = self.overlay ?? self.installOverlay(in: parent)
                self.systemCapsule?.isHidden = true
                overlay.overrideUserInterfaceStyle = style
                capsule = overlay.view
            }
            if let search = searchGeometry {
                let action = NavigationSearchButton(
                    label: search.label, expanded: search.expanded
                ) { [weak self] in self?.notifyListeners("select", data: ["id": "search"]) }
                let accessory = self.searchOverlay ?? UIHostingController(rootView: action)
                if self.searchOverlay == nil {
                    self.install(accessory, in: parent)
                    self.searchOverlay = accessory
                }
                accessory.rootView = action
                accessory.overrideUserInterfaceStyle = style
                accessory.view.frame = search.frame
                self.applyPresentation(presentation, to: accessory.view)
            } else {
                self.searchOverlay?.view.isHidden = true
            }
            self.hideStandardTabs()
            if capsule.superview !== parent.view {
                parent.view.addSubview(capsule)
                capsule.layer.mask = nil
                capsule.autoresizingMask = []
                capsule.frame = target
            }
            let current = capsule.frame
            if target != current {
                if !vertical && !wasVertical && !capsule.isHidden && !UIAccessibility.isReduceMotionEnabled
                    && current.minY == target.minY && current.size == target.size {
                    UIView.animate(withDuration: 0.2, delay: 0,
                                   options: [.beginFromCurrentState, .allowUserInteraction, .curveEaseInOut]) {
                        capsule.frame = target
                    }
                } else {
                    capsule.layer.removeAnimation(forKey: "position")
                    capsule.frame = target
                }
            }
            self.applyPresentation(presentation, to: capsule)

            call.resolve(["rendered": true])
        }
    }

    private func applyPresentation(_ presentation: String?, to control: UIView) {
        control.isHidden = presentation == "covered"
        control.isUserInteractionEnabled = presentation == nil
        control.accessibilityElementsHidden = presentation != nil
    }

    private func hideStandardTabs() {
        if #available(iOS 26, *), let tabs = standardTabs as? StandardNavigationTabs, !tabs.host.isHidden {
            tabs.endSearch()
            tabs.host.isHidden = true
        }
    }

    private func installSystemCapsule(in parent: UIViewController) -> SystemNavigationCapsule {
        let control = SystemNavigationCapsule { [weak self] id in
            self?.notifyListeners("select", data: ["id": id])
        }
        control.isHidden = true
        parent.view.addSubview(control)
        systemCapsule = control
        return control
    }

    private func installOverlay(in parent: UIViewController) -> UIHostingController<NavigationCapsule> {
        let controller = UIHostingController(rootView: NavigationCapsule(model: model) { [weak self] id in
            self?.notifyListeners("select", data: ["id": id])
        })
        install(controller, in: parent)
        overlay = controller
        return controller
    }

    private func install<Content: View>(_ controller: UIHostingController<Content>, in parent: UIViewController) {
        controller.safeAreaRegions = []
        parent.addChild(controller)
        controller.view.backgroundColor = .clear
        parent.view.addSubview(controller.view)
        controller.didMove(toParent: parent)
    }
}

/// The shared WebView owns the product surfaces. Forward touches outside
/// UIKit's navigation controls to that WebView, including taps on search results.
@available(iOS 26, *)
private final class NavigationHostView: UIView {
    weak var content: UIView?
    // UIKit adds its own outer margins around the pill and search button.
    var compactWidth: CGFloat = 0 { didSet { if oldValue != compactWidth { setNeedsLayout() } } }
    var onSearchingChange: (() -> Void)?
    var searching = false {
        didSet { if oldValue != searching { setNeedsLayout(); onSearchingChange?() } }
    }

    // Both native search bars share this responder chain. Login fields live in the sibling WebView.
    override func buildMenu(with builder: UIMenuBuilder) {
        super.buildMenu(with: builder)
        if builder.system == .context {
            builder.remove(menu: .autoFill)
        }
    }

    override func layoutSubviews() {
        super.layoutSubviews()
        let width = searching || compactWidth <= 0 ? bounds.width : min(bounds.width, compactWidth)
        content?.frame = CGRect(x: bounds.midX - width / 2, y: bounds.minY, width: width, height: bounds.height)
    }

    override func hitTest(_ point: CGPoint, with event: UIEvent?) -> UIView? {
        let hit = super.hitTest(point, with: event)
        var ancestor = hit
        while let view = ancestor, view !== self {
            if view is UIControl || view is UITabBar || view is UISearchBar || view is UIToolbar { return hit }
            ancestor = view.superview
        }
        return nil
    }
}

@available(iOS 26, *)
private final class StandardNavigationTabs: UITabBarController, UITabBarControllerDelegate, UISearchResultsUpdating, UISearchControllerDelegate, UISearchBarDelegate {
    let host = NavigationHostView()
    lazy var hostHeight = host.heightAnchor.constraint(equalToConstant: 0)
    var onSelect: ((String) -> Void)?
    var onSearch: ((String?) -> Void)?
    var restingBottom: NSLayoutConstraint?
    var keyboardBottom: NSLayoutConstraint?
    private let field = UISearchController(searchResultsController: nil)
    private lazy var padSearchBar: UISearchBar = {
        let bar = UISearchBar()
        bar.searchBarStyle = .minimal
        bar.delegate = self
        return bar
    }()
    private lazy var padSearchControls: UIStackView = {
        let close = UIButton(type: .close)
        close.addAction(UIAction { [weak self] _ in self?.endSearch() }, for: .touchUpInside)
        let controls = UIStackView(arrangedSubviews: [padSearchBar, close])
        controls.alignment = .center
        controls.translatesAutoresizingMaskIntoConstraints = false
        return controls
    }()
    private var destinations = [String: UITab]()
    private var competitionStyle: UIUserInterfaceStyle?
    private var activeSearch = false { didSet { if oldValue != activeSearch { syncKeyboardAvoidance() } } }
    private var hostExpanded = false
    private var hostSelection = ""
    private lazy var search = UISearchTab { [weak self] _ in
        let page = UIViewController()
        page.navigationItem.searchController = self?.field
        let navigation = UINavigationController(rootViewController: page)
        navigation.setNavigationBarHidden(true, animated: false)
        return navigation
    }

    /// The host rests on the bottom edge and rides the keyboard only while native search is active.
    func syncKeyboardAvoidance() {
        guard let resting = restingBottom, let keyboard = keyboardBottom else { return }
        if activeSearch || host.searching {
            resting.isActive = false
            keyboard.isActive = true
        } else {
            keyboard.isActive = false
            resting.isActive = true
        }
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        delegate = self
        host.onSearchingChange = { [weak self] in self?.syncKeyboardAvoidance() }
        mode = .tabBar
        traitOverrides.horizontalSizeClass = .compact
        view.backgroundColor = .clear
        let input = field.searchBar.searchTextField
        input.contentVerticalAlignment = .center
        input.addTarget(self, action: #selector(browseResults(_:)), for: .editingDidEndOnExit)
        field.obscuresBackgroundDuringPresentation = false
        field.searchResultsUpdater = self
        field.delegate = self
        search.image = UIImage(systemName: "magnifyingglass")
        search.automaticallyActivatesSearch = true
    }

    func apply(_ items: [NavigationCapsule.Item], selected: String, avatar: UIImage?, searchLabel: String?, expanded: Bool) {
        if destinations.isEmpty {
            competitionStyle = overrideUserInterfaceStyle
            let productTabs = items.map { item in
                let image = item.tabImage(style: overrideUserInterfaceStyle)
                let tab = UITab(title: "", image: image, identifier: item.id) { _ in UIViewController() }
                destinations[item.id] = tab
                return tab
            }
            tabs = searchLabel != nil ? productTabs + [search] : productTabs
        }
        if competitionStyle != overrideUserInterfaceStyle, let item = items.first(where: { $0.id == "competition" }) {
            competitionStyle = overrideUserInterfaceStyle
            destinations[item.id]?.image = item.tabImage(style: overrideUserInterfaceStyle)
        }
        for item in items {
            destinations[item.id]?.accessibilityLabel = item.label
            destinations[item.id]?.isEnabled = !item.disabled
        }
        updateAvatar(avatar)
        if let searchLabel, field.searchBar.placeholder != searchLabel { field.searchBar.placeholder = searchLabel }
        hostSelection = selected
        if hostExpanded && !expanded { endSearch() }
        hostExpanded = expanded
        if !activeSearch, selectedTab !== destinations[selected] { selectedTab = destinations[selected] }
    }

    func updateAvatar(_ image: UIImage?) {
        destinations["account"]?.image = image ?? UIImage(systemName: "person")
    }

    func endSearch() {
        guard activeSearch else { return }
        activeSearch = false
        if traitCollection.userInterfaceIdiom == .pad {
            padSearchBar.resignFirstResponder()
            padSearchControls.removeFromSuperview()
            padSearchBar.text = nil
            view.isHidden = false
        }
        field.isActive = false
        field.searchBar.text = nil
        selectedTab = destinations[hostSelection]
        host.searching = false
        onSearch?(nil)
    }

    func tabBarController(_ controller: UITabBarController, shouldSelectTab tab: UITab) -> Bool {
        if tab === search {
            // On iPad the bottom tab can select without presenting its text field.
            if traitCollection.userInterfaceIdiom == .pad {
                activeSearch = true
                view.isHidden = true
                padSearchBar.placeholder = field.searchBar.placeholder
                host.addSubview(padSearchControls)
                NSLayoutConstraint.activate([
                    padSearchControls.leadingAnchor.constraint(equalTo: host.safeAreaLayoutGuide.leadingAnchor),
                    padSearchControls.trailingAnchor.constraint(equalTo: host.safeAreaLayoutGuide.trailingAnchor, constant: -8),
                    padSearchControls.centerYAnchor.constraint(equalTo: host.safeAreaLayoutGuide.centerYAnchor)
                ])
                onSearch?("")
                padSearchBar.becomeFirstResponder()
                return false
            }
            // UIKit measures the search field when it activates the tab. Give it its
            // expanded width before it positions the text and attaches the keyboard.
            host.searching = true
            host.layoutIfNeeded()
            view.layoutIfNeeded()
        }
        return true
    }

    func tabBarController(_ controller: UITabBarController, didSelectTab tab: UITab, previousTab: UITab?) {
        if tab === search {
            activeSearch = true
            onSearch?(field.searchBar.text ?? "")
        } else {
            if activeSearch {
                activeSearch = false
                field.isActive = false
                field.searchBar.text = nil
                onSearch?(nil)
            }
            host.searching = false
            // UIKit can echo selectedTab assignments. Only a user reselecting the
            // current tab should send the shell back to that tab's root.
            if tab.identifier != hostSelection || tab === previousTab {
                onSelect?(tab.identifier)
            }
        }
    }

    func searchBar(_ searchBar: UISearchBar, textDidChange searchText: String) { onSearch?(searchText) }

    func searchBarSearchButtonClicked(_ searchBar: UISearchBar) { searchBar.resignFirstResponder() }

    @objc private func browseResults(_ input: UISearchTextField) {
        input.resignFirstResponder()
    }

    func updateSearchResults(for searchController: UISearchController) {
        if activeSearch { onSearch?(searchController.searchBar.text ?? "") }
    }

    func didDismissSearchController(_ searchController: UISearchController) { endSearch() }
}

/// A standalone system tab bar with a hit region equal to the shared capsule frame.
@available(iOS 16.4, *)
private final class SystemNavigationCapsule: UIView, UITabBarDelegate {
    private let tabBar = UITabBar()
    private let onSelect: (String) -> Void
    private var vertical = false
    private var ids: [String] = []
    private var accountAvatar: UIImage?
    private var accountSymbol: UIImage?
    private var iconStyle: UIUserInterfaceStyle?
    private var committedSelection: String?
    private var pendingSelection: Task<Void, Never>?

    init(onSelect: @escaping (String) -> Void) {
        self.onSelect = onSelect
        super.init(frame: .zero)
        // This standalone bar has four icon-only slots even in a full-width iPad window.
        if #available(iOS 17, *), traitCollection.userInterfaceIdiom == .pad {
            tabBar.traitOverrides.horizontalSizeClass = .compact
        }
        tabBar.delegate = self
        tabBar.tintColor = .label
        tabBar.unselectedItemTintColor = .label
        addSubview(tabBar)
    }

    required init?(coder: NSCoder) { nil }

    override func layoutSubviews() {
        super.layoutSubviews()
        // The floating pill is inset from the tab bar's side and bottom edges.
        let length = vertical ? bounds.height : bounds.width
        let thickness = vertical ? bounds.width : bounds.height
        tabBar.bounds = CGRect(x: 0, y: 0, width: length + 44, height: thickness + 22)
        tabBar.transform = vertical ? CGAffineTransform(rotationAngle: .pi / 2) : .identity
        tabBar.center = CGPoint(x: bounds.midX - (vertical ? 9 : 0),
                                y: bounds.midY + (vertical ? 0 : 9))
    }

    func apply(items: [NavigationCapsule.Item], selected: String, vertical: Bool) {
        let incomingIDs = items.map(\.id)
        let replacedItems = incomingIDs != ids || self.vertical != vertical || iconStyle != overrideUserInterfaceStyle
        if replacedItems {
            self.vertical = vertical
            iconStyle = overrideUserInterfaceStyle
            // Keep the shared top-to-bottom order in every system language.
            tabBar.semanticContentAttribute = vertical ? .forceLeftToRight : .unspecified
            setNeedsLayout()
            ids = incomingIDs
            let configuration = UIImage.SymbolConfiguration(pointSize: 18, weight: .medium)
            tabBar.setItems(items.map { item in
                let symbol = item.tabImage(style: overrideUserInterfaceStyle, configuration: configuration)
                if item.id == "account" { accountSymbol = symbol }
                let icon = item.id == "account" ? (accountAvatar ?? symbol) : symbol
                let displayIcon = vertical ? icon.map(uprightSidebarImage) : icon
                let preserveOriginal = displayIcon?.renderingMode == .alwaysOriginal
                return UITabBarItem(title: nil, image: displayIcon,
                                    selectedImage: preserveOriginal ? displayIcon : nil)
            }, animated: false)
        }
        let barItems = tabBar.items ?? []
        for (tab, item) in zip(barItems, items) {
            tab.accessibilityLabel = item.label
            tab.isEnabled = !item.disabled
        }
        // Geometry updates can arrive during a scrub. Only apply a new host selection.
        if replacedItems || selected != committedSelection || isHidden,
           let index = ids.firstIndex(of: selected), barItems.indices.contains(index) {
            pendingSelection?.cancel()
            tabBar.selectedItem = barItems[index]
            committedSelection = selected
        }
    }

    func setAvatar(_ image: UIImage?) {
        accountAvatar = image
        guard let index = ids.firstIndex(of: "account"), let tab = tabBar.items?[index] else { return }
        let icon = image ?? accountSymbol
        let displayIcon = vertical ? icon.map(uprightSidebarImage) : icon
        tab.image = displayIcon
        tab.selectedImage = image == nil ? nil : displayIcon
    }

    // Counter-rotate the glyph while UIKit rotates the entire interactive tab bar.
    private func uprightSidebarImage(_ image: UIImage) -> UIImage {
        let size = CGSize(width: image.size.height, height: image.size.width)
        return UIGraphicsImageRenderer(size: size).image { context in
            context.cgContext.translateBy(x: 0, y: size.height)
            context.cgContext.rotate(by: -.pi / 2)
            image.draw(at: .zero)
        }.withRenderingMode(image.renderingMode == .alwaysOriginal ? .alwaysOriginal : .alwaysTemplate)
    }

    func tabBar(_ tabBar: UITabBar, didSelect item: UITabBarItem) {
        guard item.isEnabled,
              let index = tabBar.items?.firstIndex(where: { $0 === item }),
              ids.indices.contains(index) else { return }
        let id = ids[index]
        pendingSelection?.cancel()
        if id != committedSelection {
            // UIKit selects immediately. Restore the host selection if navigation was rejected.
            pendingSelection = Task { @MainActor [weak self] in
                try? await Task.sleep(for: .milliseconds(400))
                guard !Task.isCancelled, let self,
                      let index = self.ids.firstIndex(where: { $0 == self.committedSelection }),
                      let items = self.tabBar.items, items.indices.contains(index) else { return }
                self.tabBar.selectedItem = items[index]
            }
        }
        onSelect(id)
    }
}

@available(iOS 16.4, *)
private struct NavigationCapsule: View {
    struct Item: Identifiable, Equatable {
        let id: String
        let label: String
        let symbol: String
        var usesAssetImage: Bool { id == "timer" || id == "tools" || id == "chat" || id == "competition" }
        let disabled: Bool

        // Both UIKit layouts keep the competition glyph neutral even on selection.
        func tabImage(style: UIUserInterfaceStyle, configuration: UIImage.SymbolConfiguration? = nil) -> UIImage? {
            guard usesAssetImage else { return UIImage(systemName: symbol, withConfiguration: configuration) }
            let image = UIImage(named: symbol)
            switch id {
            case "chat": return image?.withRenderingMode(.alwaysOriginal)
            case "competition":
                return image?.withTintColor(style == .dark ? .white : .black, renderingMode: .alwaysOriginal)
            default: return image
            }
        }

        init?(_ value: [String: Any]) {
            guard let id = value["id"] as? String, let label = value["label"] as? String else { return nil }
            switch id {
            case "timer": symbol = "StackmatG5"
            case "tools": symbol = "ToolsNavigation"
            case "chat": symbol = "RootbeastNavigation3D"
            case "account": symbol = "person"
            case "competition": symbol = "CompetitionNavigation"
            default: return nil
            }
            self.id = id
            self.label = label
            self.disabled = value["disabled"] as? Bool ?? false
        }
    }

    struct State: Equatable {
        var items: [Item] = []
        var selected = ""
        var vertical = false
    }

    final class Model: ObservableObject {
        @Published var state = State()
        @Published var avatar: UIImage?
    }

    private struct Touch {
        var progress: CGFloat?
    }

    @ObservedObject var model: Model
    let onSelect: (String) -> Void
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @GestureState private var touch: Touch?
    @State private var landingItem: String?
    @State private var settleTask: Task<Void, Never>?

    private static let settleDuration = 0.28
    private let lift = Animation.spring(response: 0.17, dampingFraction: 0.85)
    private var settle: Animation { .spring(response: Self.settleDuration, dampingFraction: 0.82) }

    var body: some View {
        GeometryReader { geometry in
            let state = model.state
            let vertical = state.vertical
            let slotWidth = vertical ? geometry.size.width : geometry.size.width / CGFloat(max(1, state.items.count))
            let slotHeight = vertical ? geometry.size.height / CGFloat(max(1, state.items.count)) : geometry.size.height
            let selectedIndex = state.items.firstIndex(where: { $0.id == state.selected }) ?? 0
            let landingIndex = state.items.firstIndex(where: { $0.id == landingItem && !$0.disabled })
            let dragPosition = touch?.progress
            let progress = dragPosition ?? CGFloat(landingIndex ?? selectedIndex)
            let raised = !reduceMotion && (touch != nil || landingIndex != nil)
            let alongScale: CGFloat = raised ? 1.20 : 1
            let crossScale: CGFloat = raised ? 1.24 : 1
            let layout = vertical ? AnyLayout(VStackLayout(spacing: 0)) : AnyLayout(HStackLayout(spacing: 0))

            ZStack(alignment: .topLeading) {
                NavigationSelectionLens(raised: raised)
                    .frame(
                        width: max(1, slotWidth - 8) * (vertical ? crossScale : alongScale),
                        height: max(1, slotHeight - 8) * (vertical ? alongScale : crossScale)
                    )
                    .animation(reduceMotion ? nil : (raised ? lift : settle), value: raised)
                    .position(x: slotWidth * (vertical ? 0.5 : progress + 0.5),
                              y: slotHeight * (vertical ? progress + 0.5 : 0.5))
                    .animation(reduceMotion || dragPosition != nil ? nil : settle, value: progress)
                    .allowsHitTesting(false)
                    .accessibilityHidden(true)

                layout {
                    ForEach(state.items) { item in
                        Button {
                            select(item)
                        } label: {
                            Group {
                                if item.id == "account", let avatar = model.avatar {
                                    Image(uiImage: avatar).renderingMode(.original)
                                } else if item.id == "chat" {
                                    Image(item.symbol).renderingMode(.original)
                                } else if item.usesAssetImage {
                                    Image(item.symbol).renderingMode(.template)
                                } else {
                                    NavigationIcon(symbol: item.symbol)
                                }
                            }
                                .frame(width: slotWidth, height: slotHeight)
                                .contentShape(Rectangle())
                        }
                        .buttonStyle(.plain)
                        .disabled(item.disabled)
                        .accessibilityLabel(Text(verbatim: item.label))
                        .accessibilityAddTraits(item.id == state.selected ? [.isSelected] : [])
                    }
                }
            }
            .contentShape(Capsule())
            .simultaneousGesture(
                DragGesture(minimumDistance: 0)
                    .updating($touch) { drag, contact, _ in
                        guard state.items.contains(where: { !$0.disabled }) else { return }
                        contact = Touch(progress: position(
                            for: drag, size: geometry.size, state: state, tracking: contact?.progress != nil
                        ))
                    }
                    .onEnded { drag in
                        guard let progress = position(
                            for: drag, size: geometry.size, state: state, tracking: touch?.progress != nil
                        ) else { return }
                        let index = Int(progress.rounded())
                        guard state.items.indices.contains(index) else { return }
                        select(state.items[index])
                    }
            )
        }
        .background(.regularMaterial, in: Capsule())
        .onDisappear {
            settleTask?.cancel()
            landingItem = nil
        }
    }

    private func position(for drag: DragGesture.Value, size: CGSize, state: State, tracking: Bool) -> CGFloat? {
        let distance = state.vertical ? drag.translation.height : drag.translation.width
        let crossDistance = state.vertical ? drag.translation.width : drag.translation.height
        let length = state.vertical ? size.height : size.width
        let start = state.vertical ? drag.startLocation.y : drag.startLocation.x
        guard length > 0, tracking || (abs(distance) >= 2 && abs(distance) > abs(crossDistance)) else { return nil }

        // Preserve the original offset between the finger and the lens center.
        let last = CGFloat(max(0, state.items.count - 1))
        let slotLength = length / (last + 1)
        let startSlot = min(last, max(0, (start / slotLength).rounded(.down)))
        return min(last, max(0, startSlot + distance / slotLength))
    }

    private func select(_ item: Item) {
        guard !item.disabled else { return }
        if !reduceMotion {
            // Start settling locally while the host commits the destination.
            settleTask?.cancel()
            landingItem = item.id
            settleTask = Task { @MainActor in
                try? await Task.sleep(for: .seconds(Self.settleDuration))
                guard !Task.isCancelled else { return }
                landingItem = nil
            }
        }
        onSelect(item.id)
    }
}

private struct NavigationSelectionLens: View {
    let raised: Bool
    @Namespace private var lensNamespace
    @Environment(\.accessibilityReduceTransparency) private var reduceTransparency

    var body: some View {
        ZStack {
            Capsule()
                .fill(Color(uiColor: .tertiarySystemFill))
                .opacity(usesGlass ? 0 : 1)
            #if compiler(>=6.2)
            if #available(iOS 26, *) {
                // Keep the moving lens separate from the bar's fixed backdrop.
                GlassEffectContainer {
                    if usesGlass {
                        Color.clear
                            .glassEffect(.regular.interactive(), in: .capsule)
                            .glassEffectID("selection", in: lensNamespace)
                            .glassEffectTransition(.materialize)
                    }
                }
            }
            #endif
        }
    }

    private var usesGlass: Bool {
        #if compiler(>=6.2)
        if #available(iOS 26, *) { return raised && !reduceTransparency }
        #endif
        return false
    }
}

private struct NavigationSearchButton: View {
    let label: String
    let expanded: Bool
    let action: () -> Void
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    var body: some View {
        Button(action: action) {
            ZStack {
                NavigationIcon(symbol: "magnifyingglass")
                    .opacity(expanded ? 0 : 1)
                    .scaleEffect(expanded ? 0.8 : 1)
                NavigationIcon(symbol: "xmark")
                    .opacity(expanded ? 1 : 0)
                    .scaleEffect(expanded ? 1 : 0.8)
            }
            .animation(reduceMotion ? nil : .easeInOut(duration: 0.18), value: expanded)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .contentShape(Circle())
        }
        .buttonStyle(.plain)
        .accessibilityLabel(Text(verbatim: label))
        .modifier(NavigationGlass())
    }
}

private struct NavigationIcon: View {
    let symbol: String

    var body: some View {
        Image(systemName: symbol)
            .font(.system(size: 22, weight: .medium))
            .frame(width: 24, height: 24)
    }
}

private struct NavigationGlass: ViewModifier {
    var interactive = true

    func body(content: Content) -> some View {
        #if compiler(>=6.2)
        if #available(iOS 26, *) {
            content.glassEffect(.regular.interactive(interactive), in: .capsule)
        } else {
            content.background(.regularMaterial, in: Capsule())
        }
        #else
        content.background(.regularMaterial, in: Capsule())
        #endif
    }
}
