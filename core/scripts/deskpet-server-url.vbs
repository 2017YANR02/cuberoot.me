Option Explicit
If WScript.Arguments.Count <> 1 Then WScript.Quit 1
If WScript.Arguments(0) <> "cuberoot-dev://switch-to-local" Then WScript.Quit 1
Dim sh, fs, home, command, q
Set sh = CreateObject("WScript.Shell")
Set fs = CreateObject("Scripting.FileSystemObject")
home = sh.ExpandEnvironmentStrings("%LOCALAPPDATA%") & "\CubeRoot"
command = sh.ExpandEnvironmentStrings("%APPDATA%") & "\npm\cuberoot.cmd"
If Not fs.FileExists(command) Then
  MsgBox "Complete CubeRoot local development setup on this PC first.", vbInformation, "CubeRoot"
  WScript.Quit 1
End If
If Not fs.FolderExists(home) Then fs.CreateFolder(home)
q = Chr(34)
sh.Environment("PROCESS")("CUBEROOT_SWITCH_TO_LOCAL") = "1"
sh.Environment("PROCESS")("CUBEROOT_LOCAL_COMMAND") = command
sh.Environment("PROCESS")("CUBEROOT_LOCAL_LOG") = home & "\local-server.log"
' Only the fixed, locally registered command is executed. Never pass URL text to cmd.
sh.Run q & sh.ExpandEnvironmentStrings("%ComSpec%") & q & " /d /v:off /s /c " & q & q & "%CUBEROOT_LOCAL_COMMAND%" & q & " --reuse >>" & q & "%CUBEROOT_LOCAL_LOG%" & q & " 2>&1" & q, 0, False
