param(
    [string]$filePath,
    [string]$activePage
)

$content = [System.IO.File]::ReadAllText($filePath)

$newSidebar = @"
    <!-- Sidebar -->
    <div class="w-64 bg-brand-blue flex flex-col justify-between flex-shrink-0 transition-all duration-300">
        <div>
            <!-- Logo -->
            <a href="agent-dashboard.html" class="p-6 flex items-center gap-3 hover:opacity-90 transition-opacity">
                <div
                    class="w-8 h-8 bg-brand-green rounded-lg flex items-center justify-center text-white font-bold text-lg">
                    1</div>
                <h1 class="text-white font-bold text-lg tracking-wide">OneUs Agent</h1>
            </a>

            <!-- Nav Links -->
            <nav class="mt-6 space-y-2 px-4">
                <a href="agent-dashboard.html"
                    class="flex items-center gap-3 px-4 py-3 $(if ($activePage -eq 'overview') { "text-white bg-white/10 rounded-xl relative overflow-hidden group" } else { "text-blue-200 hover:text-white hover:bg-white/5 rounded-xl transition-colors" })">
                    $(if ($activePage -eq 'overview') { "<div class='absolute left-0 top-0 bottom-0 w-1 bg-brand-green rounded-r-full'></div>" })
                    <i class="fa-solid fa-chart-line w-5 text-center"></i>
                    <span class="font-medium">Overview</span>
                </a>

                <a href="agent-tasks.html"
                    class="flex items-center gap-3 px-4 py-3 $(if ($activePage -eq 'tasks') { "text-white bg-white/10 rounded-xl relative overflow-hidden group" } else { "text-blue-200 hover:text-white hover:bg-white/5 rounded-xl transition-colors" })">
                    $(if ($activePage -eq 'tasks') { "<div class='absolute left-0 top-0 bottom-0 w-1 bg-brand-green rounded-r-full'></div>" })
                    <i class="fa-solid fa-list-check w-5 text-center"></i>
                    <span class="font-medium">My Tasks</span>
                </a>

                <a href="agent-notifications.html"
                    class="flex items-center gap-3 px-4 py-3 $(if ($activePage -eq 'notifications') { "text-white bg-white/10 rounded-xl relative overflow-hidden group" } else { "text-blue-200 hover:text-white hover:bg-white/5 rounded-xl transition-colors" })">
                    $(if ($activePage -eq 'notifications') { "<div class='absolute left-0 top-0 bottom-0 w-1 bg-brand-green rounded-r-full'></div>" })
                    <i class="fa-solid fa-bell w-5 text-center"></i>
                    <span class="font-medium">Notifications</span>
                </a>
            </nav>
        </div>

        <!-- User Profile -->
        <div class="p-4 border-t border-white/10">
            <div class="flex items-center gap-3 mb-4 px-2">
                <div
                    class="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-brand-blue font-bold">
                    A</div>
                <div>
                    <p class="text-white text-sm font-bold">Agent</p>
                    <p class="text-blue-200 text-xs">Field Agent</p>
                </div>
            </div>
            <a href="index.html"
                class="block w-full py-2 bg-brand-dark hover:bg-opacity-80 text-white text-center text-sm font-bold rounded-lg transition-colors">
                Logout
            </a>
        </div>
    </div>
"@

# Regex to match the sidebar block robustly
$content = $content -replace '(?s)<!-- Sidebar -->.*?<!-- Main Content -->', ($newSidebar + "`n`n    <!-- Main Content -->")
[System.IO.File]::WriteAllText($filePath, $content)
