.PHONY: dev build prod stop logs clean install

## Install all dependencies
install:
	cd backend && npm install
	cd frontend && npm install

## Start development servers (backend + frontend concurrently)
dev:
	@echo "Starting development servers..."
	@(cd backend && cp -n .env.example .env 2>/dev/null || true && npm run dev &) && \
	 (cd frontend && cp -n .env.example .env 2>/dev/null || true && npm run dev)

## Build backend and frontend for production
build:
	cd backend && npm run build
	cd frontend && npm run build

## Run with Docker Compose (production)
prod:
	@echo "Starting production stack with Docker..."
	docker compose up -d --build

## Stop Docker production stack
stop:
	docker compose down

## View container logs
logs:
	docker compose logs -f

## Remove containers, volumes and images
clean:
	docker compose down -v --rmi local

## One-liner: install, build and start prod
deploy: install build prod
