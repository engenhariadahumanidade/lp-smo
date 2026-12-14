FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY index.html wa.html style.css main.js guia-roda-estruturada.pdf /usr/share/nginx/html/
COPY img/edh /usr/share/nginx/html/img/edh
COPY img/guia /usr/share/nginx/html/img/guia
EXPOSE 80
