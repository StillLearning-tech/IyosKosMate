@echo off
title KosMate [8081] - Web Traefik Ingress
echo Menjalankan Port-Forward KosMate Ingress di http://localhost:8081 ...
:loop
kubectl port-forward service/traefik 8081:80 -n traefik
echo Koneksi port-forward terputus, menyambungkan ulang dalam 2 detik...
timeout /t 2 >nul
goto loop
