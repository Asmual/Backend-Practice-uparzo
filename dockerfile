# Use an official lightweight Node.js image
FROM node:22-alpine

# Set the working directory inside the container
WORKDIR /app

# Enable pnpm via corepack
RUN corepack enable

# Copy package files first (optimizes build caching)
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./

# Install dependencies cleanly using lockfile
RUN pnpm install --frozen-lockfile

# Copy the rest of the backend code
COPY . .

# Generate Prisma client
RUN pnpm exec prisma generate

# Expose the port the app runs on
EXPOSE 5000

# Command to start the backend
CMD ["pnpm", "dev"]
