Option Explicit

Dim fso, shell, appDir, nodeExe, serverScript, url, healthUrl, i, browserExe
Set fso = CreateObject("Scripting.FileSystemObject")
Set shell = CreateObject("WScript.Shell")

appDir = fso.GetParentFolderName(WScript.ScriptFullName)
nodeExe = "C:\Program Files\nodejs\node.exe"
serverScript = fso.BuildPath(appDir, "server\prodServer.mjs")
url = "http://localhost:5173"
healthUrl = "http://127.0.0.1:5173/api/health"

Function ServerIsUp()
  On Error Resume Next
  Dim http
  Set http = CreateObject("WinHttp.WinHttpRequest.5.1")
  http.SetTimeouts 400, 400, 400, 400
  http.Open "GET", healthUrl, False
  http.Send
  If Err.Number = 0 And http.Status = 200 Then
    ServerIsUp = True
  Else
    ServerIsUp = False
  End If
  On Error GoTo 0
End Function

If Not ServerIsUp() Then
  shell.Run "cmd /c cd /d """ & appDir & """ && """ & nodeExe & """ """ & serverScript & """", 0, False
  For i = 1 To 18
    WScript.Sleep 300
    If ServerIsUp() Then Exit For
  Next
End If

If fso.FileExists("C:\Program Files\Google\Chrome\Application\chrome.exe") Then
  browserExe = "C:\Program Files\Google\Chrome\Application\chrome.exe"
  shell.Run """" & browserExe & """ --app=" & url, 1, False
ElseIf fso.FileExists("C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe") Then
  browserExe = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
  shell.Run """" & browserExe & """ --app=" & url, 1, False
Else
  shell.Run url, 1, False
End If
