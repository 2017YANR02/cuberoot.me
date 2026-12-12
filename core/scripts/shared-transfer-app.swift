import SwiftUI

// This distribution has no checkout, shell commands, Windows credentials,
// admin links or developer workspace. It uses exactly the same transfer panel.
@main
struct SharedTransferApp:App {
    var body:some Scene {
        Window("CubeRoot Dev", id:"transfers") {
            ScrollView {
                VStack(alignment:.leading,spacing:22){
                    Label(Locale.preferredLanguages.first?.hasPrefix("zh")==true ? "桌面联动" : "Desktop Devices",systemImage:"rectangle.connected.to.line.below")
                        .font(.largeTitle.bold())
                    FileTransfersView()
                }.padding(28).frame(maxWidth:680).frame(maxWidth:.infinity)
            }.frame(minWidth:540,minHeight:360)
        }.defaultSize(width:700,height:520)
    }
}
