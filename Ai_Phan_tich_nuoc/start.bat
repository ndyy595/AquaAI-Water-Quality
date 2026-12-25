@echo off
title AquaAI - Phan Tich & Du Doan Chat Luong Nuoc
color 0b
echo =====================================================================
echo       AQUAAI - HE THONG PHAN TICH VA DU DOAN CHAT LUONG NUOC
echo                 Tieu Chuan QCVN 01-1:2018/BYT ^& WHO
echo =====================================================================
echo.
echo [1/2] Dang kiem tra moi truong Python...
python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [LOI] Khong tim thay Python tren he thong.
    echo Ban hay mo file index.html truc tiep bang trinh duyet Edge/Chrome nhe!
    pause
    start index.html
    exit /b
)

echo [2/2] Dang khoi chay Web Server cuc bo tai http://localhost:8080 ...
echo.
python server.py
pause
