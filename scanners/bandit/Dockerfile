# Bandit (Python security linter) image used by AISec Audit.
# Build:  docker build -t aisec-bandit:latest scanners/bandit
FROM python:3.12-slim

RUN pip install --no-cache-dir bandit==1.8.0 \
    && useradd --create-home scanner

USER scanner
WORKDIR /src
ENTRYPOINT ["bandit"]
