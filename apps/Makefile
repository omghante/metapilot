.PHONY: setup dev build lint typecheck test clean

setup:
	yarn install --frozen-lockfile

dev:
	yarn dev

build:
	yarn build

start:
	yarn start

lint:
	yarn lint

typecheck:
	npx tsc --noEmit

test:
	yarn test

clean:
	rm -rf .next node_modules
