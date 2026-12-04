git add routes/api.js public/style.css
if ($LASTEXITCODE -eq 0) {
    git commit -F .git/COMMIT_EDITMSG_TEMP
    if ($LASTEXITCODE -eq 0) {
        git push
    }
}
