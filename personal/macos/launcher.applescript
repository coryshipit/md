on run
    try
        set launcher to (POSIX path of (path to application support from user domain)) & "DoocsMD/runtime/editor"
        do shell script (quoted form of launcher) & " open"
    on error errorMessage
        display alert "无法打开 Doocs MD" message errorMessage as warning buttons {"好"} default button "好"
    end try
end run
