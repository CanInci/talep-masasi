git add routes/api.js views/form.ejs
if ($LASTEXITCODE -eq 0) {
    git commit -F .git/COMMIT_MSG
    if ($LASTEXITCODE -eq 0) {
        git push
    }
}
