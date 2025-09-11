# Context7 VSCode Extension Makefile
# Implements preflight context checking for data resources

.PHONY: context install build clean help

# Default target
help:
	@echo "Available targets:"
	@echo "  context    - Run preflight context check"
	@echo "  install    - Install dependencies"
	@echo "  build      - Build the extension"
	@echo "  clean      - Clean build artifacts"

# Install dependencies
install:
	npm install

# Build the extension
build: install
	npm run compile

# Preflight context check
context: build
	@echo "Running preflight context check..."
	node out/preflight.js

# Clean build artifacts
clean:
	rm -rf out/
	rm -rf node_modules/