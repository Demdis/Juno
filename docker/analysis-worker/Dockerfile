FROM ghcr.io/astral-sh/uv:python3.12-bookworm-slim
WORKDIR /app
COPY services/analysis-worker/pyproject.toml services/analysis-worker/uv.lock ./
COPY services/analysis-worker/src ./src
RUN uv sync --frozen --no-dev
ENV PYTHONUNBUFFERED=1
COPY docker/analysis-worker/start.sh /start.sh
RUN chmod +x /start.sh
CMD ["/start.sh"]
