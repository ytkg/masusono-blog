# Run using bin/ci

CI.run do
  step "Setup", "bin/setup --skip-server"

  step "Style: Ruby", "bin/rubocop"

  step "Security: Gem audit", "bin/bundler-audit"
  step "Security: Brakeman code analysis", "bin/brakeman --quiet --no-pager --exit-on-warn --exit-on-error"
  step "Tests: Prepare database", "env RAILS_ENV=test bin/rails db:prepare"
  step "Tests: Build Vite assets", "env RAILS_ENV=test VITE_RUBY_MODE=test bundle exec vite build"
  step "Tests: RSpec", "env RAILS_ENV=test COVERAGE=true FAST_RSPEC_CONFIRM=0 bundle exec rspec"
  step "Style: Frontend", "npm run lint"
  step "Format: Frontend", "npm run format:check"
  step "Tests: Coverage badges", "node --test .github/scripts/publish-coverage.test.cjs"
  step "Tests: Frontend", "npm run test:coverage"
  step "Tests: SSR", "npm run test:ssr"

  # Optional: set a green GitHub commit status to unblock PR merge.
  # Requires the `gh` CLI and `gh extension install basecamp/gh-signoff`.
  # if success?
  #   step "Signoff: All systems go. Ready for merge and deploy.", "gh signoff"
  # else
  #   failure "Signoff: CI failed. Do not merge or deploy.", "Fix the issues and try again."
  # end
end
