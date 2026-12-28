FROM python:3.12-slim
WORKDIR /srv/watr
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt && useradd --system --create-home pilot && mkdir /var/lib/watr && chown pilot /var/lib/watr
COPY backend ./backend
COPY android/app/src/main/assets/index.html ./android/app/src/main/assets/index.html
ENV DATABASE_URL=/var/lib/watr/pilot.sqlite3
USER pilot
EXPOSE 8000
CMD ["python","-m","uvicorn","backend.main:app","--host","0.0.0.0","--port","8000","--no-access-log"]
