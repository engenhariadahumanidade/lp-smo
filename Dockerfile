FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY index.html wa.html style.css main.js guia-roda-estruturada.pdf kit-1o-cliente-empresa.pdf agua-do-aquario.mp4 por-dentro.mp4 /usr/share/nginx/html/
COPY img/edh /usr/share/nginx/html/img/edh
COPY img/guia /usr/share/nginx/html/img/guia
COPY img/kit /usr/share/nginx/html/img/kit
EXPOSE 80
