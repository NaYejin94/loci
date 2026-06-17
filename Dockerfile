# loci production image (amd64). Built on WSL, shipped to the OCI micro.
FROM node:20-bookworm-slim

WORKDIR /app

# openssl: required by Prisma query engine on Debian/Ubuntu.
RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

RUN corepack enable && corepack prepare pnpm@10.15.1 --activate

# Install deps (incl. dev — needed for the build). postinstall runs `prisma generate`.
COPY package.json pnpm-lock.yaml ./
COPY prisma ./prisma
RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm build

ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
EXPOSE 3000

# Apply schema to the (fresh) Postgres, then start. Single café prototype: db push, no migrations.
CMD ["sh", "-c", "pnpm prisma db push --skip-generate --accept-data-loss && pnpm start"]
