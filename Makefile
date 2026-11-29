SHELL := bash

.PHONY: build lint unit-test

build:
	npm ci
	npm run build

lint:
	npm ci
	npm run lint

unit-test:
	npm ci
	npm test
