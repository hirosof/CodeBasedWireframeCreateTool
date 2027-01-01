; インストーラーに差し込む処理。
; 初期のインストール先を %LOCALAPPDATA%\hirosof\CodeBasedWireframeCreateTool にし、
; アンインストールのとき、アプリが作ったフォルダーと、関連付けの残りを片付ける。

!define APP_NAME "CodeBasedWireframeCreateTool"
!define APP_FOLDER "hirosof\${APP_NAME}"

; .onInit で標準のインストール先が決まった後、画面を出す前に呼ばれる
!define MUI_CUSTOMFUNCTION_GUIINIT UseAppFolder

Function UseAppFolder
  ; ほかの場所が指定されているときと、前回の場所を引き継ぐときは変えない
  StrCmp $INSTDIR "$LOCALAPPDATA\${APP_NAME}" 0 done
  ReadRegStr $0 HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\${APP_NAME}" "UninstallString"
  StrCmp $0 "" 0 done
  StrCpy $INSTDIR "$LOCALAPPDATA\${APP_FOLDER}"
  done:
FunctionEnd

!macro NSIS_HOOK_PREINSTALL
  ; 画面を出さないインストール（/S）では、上の処理が呼ばれない
  ${If} ${Silent}
    Call UseAppFolder
    SetOutPath $INSTDIR
    ; 標準の場所に作られたフォルダーを、空なら消す
    RMDir "$LOCALAPPDATA\${APP_NAME}"
  ${EndIf}
!macroend

; 右クリックの項目の文を日本語にし、関連付けを、開いているエクスプローラーに伝える
!macro NSIS_HOOK_POSTINSTALL
  WriteRegStr HKCU "Software\Classes\${APP_NAME}.wfdata\shell\open" "" "${APP_NAME} で開く"
  WriteRegStr HKCU "Software\Classes\${APP_NAME}.wfproj\shell\open" "" "${APP_NAME} で開く"
  !insertmacro UPDATEFILEASSOC
!macroend

; 標準の処理は、更新のたびに自分の登録を「前の登録」として控えるため、外した後も拡張子の登録が残る。
; ほかのアプリの登録は残し、自分のものか空のものだけを消す
!macro CLEAN_ASSOCIATION EXT
  ReadRegStr $0 HKCU "Software\Classes\.${EXT}" ""
  ${If} $0 == ""
  ${OrIf} $0 == "${APP_NAME}.${EXT}"
    DeleteRegValue HKCU "Software\Classes\.${EXT}" ""
  ${EndIf}
  DeleteRegValue HKCU "Software\Classes\.${EXT}" "${APP_NAME}.${EXT}_backup"
  DeleteRegKey /ifnosubkeys /ifnovalues HKCU "Software\Classes\.${EXT}"
!macroend

!macro NSIS_HOOK_POSTUNINSTALL
  ${If} $UpdateMode <> 1
    !insertmacro CLEAN_ASSOCIATION "wfdata"
    !insertmacro CLEAN_ASSOCIATION "wfproj"
    !insertmacro UPDATEFILEASSOC
  ${EndIf}
  ${If} $DeleteAppDataCheckboxState = 1
  ${AndIf} $UpdateMode <> 1
    RMDir /r "$APPDATA\${APP_FOLDER}"
    RMDir /r "$LOCALAPPDATA\${APP_FOLDER}\data"
  ${EndIf}
  ; /r を付けない RMDir は、空のフォルダーだけを消す
  RMDir "$APPDATA\hirosof"
  RMDir "$LOCALAPPDATA\${APP_FOLDER}"
  RMDir "$LOCALAPPDATA\hirosof"
!macroend
