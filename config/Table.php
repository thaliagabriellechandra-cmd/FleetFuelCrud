-- FleetFuel schema: normalized to the five 3NF entities in the Excel workbook.
-- Run this file in fleetfuel_db before importing the 3NF sheet data.
CREATE TABLE IF NOT EXISTS Customer (
  customer_id VARCHAR(20) NOT NULL,
  customer_name VARCHAR(255) NOT NULL,
  account_status VARCHAR(30),
  phone_number VARCHAR(30) NULL,
  PRIMARY KEY (customer_id),
  UNIQUE KEY uq_customer_phone (phone_number)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS Truck (
  truck_id VARCHAR(20) NOT NULL,
  unit_number VARCHAR(30),
  model_year VARCHAR(10),
  fuel_type VARCHAR(30),
  truck_status VARCHAR(30),
  PRIMARY KEY (truck_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS Driver (
  driver_id VARCHAR(20) NOT NULL,
  driver_name VARCHAR(255),
  employment_status VARCHAR(30),
  PRIMARY KEY (driver_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS Route (
  route_id VARCHAR(20) NOT NULL,
  origin_city VARCHAR(120) NOT NULL,
  destination_city VARCHAR(120) NOT NULL,
  typical_distance_km VARCHAR(50),
  PRIMARY KEY (route_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS Shipment (
  shipment_id VARCHAR(20) NOT NULL,
  customer_id VARCHAR(20) NOT NULL,
  truck_id VARCHAR(20) NOT NULL,
  driver_id VARCHAR(20) NOT NULL,
  route_id VARCHAR(20) NOT NULL,
  shipment_date DATE NOT NULL,
  shipment_type VARCHAR(40),
  cargo_weight_kg VARCHAR(50),
  actual_distance_km VARCHAR(50),
  actual_duration_hours VARCHAR(50),
  shipment_revenue VARCHAR(50),
  PRIMARY KEY (shipment_id),
  CONSTRAINT fk_shipment_customer FOREIGN KEY (customer_id) REFERENCES Customer(customer_id),
  CONSTRAINT fk_shipment_truck FOREIGN KEY (truck_id) REFERENCES Truck(truck_id),
  CONSTRAINT fk_shipment_driver FOREIGN KEY (driver_id) REFERENCES Driver(driver_id),
  CONSTRAINT fk_shipment_route FOREIGN KEY (route_id) REFERENCES Route(route_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- phone_number is an alternate key (UNIQUE), while customer_id remains the primary key.
-- The provided 3NF_Customer sheet has no phone_number column, so it is NULL until valid
-- phone numbers are supplied. MySQL permits multiple NULL values in a UNIQUE column.
