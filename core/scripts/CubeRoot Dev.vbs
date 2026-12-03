Option Explicit
Dim sh, files, script, q
Set sh = CreateObject("WScript.Shell")
Set files = CreateObject("Scripting.FileSystemObject")
script = files.BuildPath(files.GetParentFolderName(WScript.ScriptFullName), "dev-workbench\serve.mjs")
q = Chr(34)
On Error Resume Next
sh.Run "node.exe " & q & script & q & " --browser", 0, False
If Err.Number <> 0 Then MsgBox "Install the Node.js version required by CubeRoot and reopen this file.", vbInformation, "CubeRoot Dev"
