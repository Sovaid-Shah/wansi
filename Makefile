.PHONY: test backend-test frontend-test e2e seed run-api run-web

VENV ?= .venv312/bin

backend-test:
	cd backend && ../$(VENV)/pytest -q

frontend-test:
	cd web && npm test -- --run

e2e:
	cd web && npx playwright test

test: backend-test frontend-test

seed:
	cd backend && ../$(VENV)/python manage.py seed_demo

run-api:
	cd backend && ../$(VENV)/python manage.py runserver 8000

run-web:
	cd web && npm run dev
