#use node:22
#alpine is smaller
FROM node:22-alpine


#create a working director
WORKDIR /app 

#install the dependencies 
COPY package.json package-lock.json ./
RUN npm ci #clean install or fresh install


#copy the source and build it
COPY . .
RUN npm run build 


#Environment variables
ENV NODE_ENV=production
EXPOSE 3000


#upload image
CMD ["npm", "start"]