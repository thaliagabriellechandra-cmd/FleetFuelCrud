FLEETFUEL - XAMPP / MYSQL SETUP (CSV TABLE VERSION)

1. Copy the entire fleetfuel_crud folder into C:\xampp\htdocs\fleetfuel
2. Start Apache and MySQL from XAMPP Control Panel.
3. In phpMyAdmin, select database fleetfuel_db.
4. If you have not created shipments_new yet, select the SQL tab and run fleetfuel_shipments_new.sql.
   The table uses VARCHAR columns so original CSV values and IDs remain text.
5. Import your original CSV into shipments_new:
   - Select fleetfuel_db > shipments_new > Import.
   - Choose the original CSV file.
   - Format: CSV.
   - Ensure the first row contains the column names and the import maps to the 22 matching columns.
   - Do not import into the old `shipments` table.
6. The PHP API in api/shipments.php is configured to use shipments_new.
7. If your MySQL root account has a password, edit config/database.php and set $password.
8. Open http://localhost/fleetfuel/ in your browser. Do not open index.html directly and do not use Live Server.

Important:
- This version uses the original shipment_id (for example LOAD00000001) as the primary key.
- Truck, driver, customer, and route IDs are treated as text, not numbers.
- Existing `shipments` table is not used or deleted.
- The frontend displays shipment IDs and numeric-looking CSV values as stored, without adding an SHP- prefix or formatting the displayed raw values.
- When creating a new shipment, enter a unique Shipment ID.
