$logoPath = "assets/images/logo-new.png"
$files = Get-ChildItem -Path "*.html" -Recurse

foreach ($file in $files) {
    $content = [System.IO.File]::ReadAllText($file.FullName)
    
    # 1. Fix the corruption "$Matches[1]"
    if ($content -match '\$Matches\[1\]') {
        # Try to find what was supposed to be there. Usually the <a> tag.
        # But wait, I can just replace the whole messed up line.
        $content = [regex]::Replace($content, '\$Matches\[1\]<img src="assets/images/logo-new\.png".*?>', {
                param($m)
                # We need to recover the <a> tag. Since I know the pattern:
                # It was likely inside a sidebar.
                # I'll just look for cases where the <a> tag is immediately preceding the corruption if possible,
                # but wait, the corruption replaced the div but was supposed to keep the <a>.
                # Let's see the context again from admin-dashboard.html
                return "" # I'll use a better approach below
            })
    }

    # RE-DO with a safe approach:
    # First, restore the old placeholders if they were corrupted, or just replace the corruption.
    # Actually, the corruption is in line 36 of admin-dashboard: 
    # 36: $Matches[1]<img src="assets/images/logo-new.png" class="w-8 h-8 object-contain flex-shrink-0" alt="OneUs Logo">
    # The previous line was:
    # 35: <!-- Logo -->
    # 36: <a href="admin-dashboard.html" class="p-6 flex items-center gap-3 hover:opacity-90 transition-opacity">
    
    # So the regex replacement replaced the WHOLE <a> tag with $Matches[1] and the img.
    # BUT $Matches[1] was literal.
    
    # I'll fix it by finding the <a> tag again.
    
    # Let's just do a clean replacement on all files.
    
    # First, cleanup the literal corruption
    # I'll replace any line starting with $Matches[1] with a guess of the correct <a> tag based on filename
    # OR better: I'll use the filenames to reconstruct.
}
