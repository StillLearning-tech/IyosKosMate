@echo off
title KosMate - Traefik Ingress
echo Starting KosMate Ingress...
kubectl port-forward service/traefik 8081:80 -n traefik
pause