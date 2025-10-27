@echo off
echo ================================
echo     STARTING XAMPP SERVICES
echo ================================
echo.

echo Starting Apache...
start /wait "Apache" "F:\xampp\apache_start.bat"

echo Starting MySQL...
start /wait "MySQL" "F:\xampp\mysql_start.bat"

echo.
echo ================================
echo    XAMPP SERVICES STARTED!
echo ================================
echo.
echo Apache and MySQL are now running.
echo You can now use your React application.
echo.
echo To stop services later, run:
echo F:\xampp\apache_stop.bat
echo F:\xampp\mysql_stop.bat
echo.
pause