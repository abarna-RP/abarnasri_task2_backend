# backend/Dockerfile
FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm install

# Copy source code
COPY . .

# Create .env file from environment variables
RUN touch .env

# Expose port
EXPOSE 5000

# Start the app
CMD ["npm", "start"]