# syntax=docker/dockerfile:1.7
# LegalConsult.md app image.
# Build context = the release root (the folder that holds server/ and site/):
#   docker compose -f server/deploy/compose.yaml build
# Only the files allow-listed in Dockerfile.dockerignore enter the build.
#
# Pin the base by digest after the first good build:
#   docker image inspect python:3.14-slim-trixie --format '{{index .RepoDigests 0}}'
ARG PYTHON_IMAGE=python:3.14-slim-trixie

FROM ${PYTHON_IMAGE} AS deps
ENV PIP_NO_CACHE_DIR=1 PIP_DISABLE_PIP_VERSION_CHECK=1 PYTHONDONTWRITEBYTECODE=1
COPY server/deploy/requirements.lock /tmp/requirements.lock
RUN python -m venv /venv \
 && /venv/bin/pip install -r /tmp/requirements.lock \
 && /venv/bin/python -m compileall -q /venv/lib \
 && /venv/bin/pip uninstall -y pip

FROM ${PYTHON_IMAGE}
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PATH=/venv/bin:/usr/local/bin:/usr/bin:/bin \
    LC_NO_DOTENV=1 \
    LC_HOST=0.0.0.0 \
    LC_PORT=8421 \
    LC_DATA=/data \
    LC_SITE=/app/site \
    LC_KB=/app/server/kb/fiscal.json \
    LC_CATALOG=/data/catalog.json

# Fixed uid/gid 10001: the host data folder is owned by the same numbers.
RUN groupadd --system --gid 10001 lc \
 && useradd --system --uid 10001 --gid 10001 --no-create-home --home-dir /nonexistent --shell /usr/sbin/nologin lc \
 && mkdir -p /data /app/server \
 && chown 10001:10001 /data && chmod 0700 /data \
 && rm -rf /var/lib/apt/lists/* /root/.cache

COPY --from=deps /venv /venv
COPY server/server.py /app/server/server.py
COPY server/kb /app/server/kb
# Seed only: the live catalogue (prices edited in admin) lives in /data/catalog.json.
COPY server/catalog.json /app/server/catalog.seed.json
COPY site /app/site
COPY server/deploy/entrypoint.sh /usr/local/bin/lc-entrypoint
COPY server/deploy/health.py /usr/local/lib/lc/health.py
RUN find /app -name '.DS_Store' -delete \
 && chmod -R a+rX,go-w /app /usr/local/lib/lc \
 && chmod 0755 /usr/local/bin/lc-entrypoint

USER 10001:10001
WORKDIR /app/server
EXPOSE 8421
VOLUME ["/data"]
STOPSIGNAL SIGTERM
HEALTHCHECK --interval=30s --timeout=6s --start-period=15s --retries=3 \
  CMD ["python", "/usr/local/lib/lc/health.py"]
ENTRYPOINT ["/usr/local/bin/lc-entrypoint"]
CMD ["python", "/app/server/server.py"]
