test-backend:
	python3 -m unittest discover -s backend/tests -v

predeploy: test-backend
	@echo "Predeploy checks passed."
