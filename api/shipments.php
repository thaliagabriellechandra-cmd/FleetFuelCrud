<?php
header('Content-Type: application/json; charset=utf-8');
require_once __DIR__ . '/../config/database.php';
function respond($data, int $status=200): void { http_response_code($status); echo json_encode($data, JSON_UNESCAPED_UNICODE); exit; }
function inputData(): array { $d=json_decode(file_get_contents('php://input'),true); if(!is_array($d)) respond(['success'=>false,'message'=>'Invalid JSON request.'],400); return $d; }
function nextShipmentId(mysqli $conn): string {
  $r=$conn->query("SELECT MAX(CAST(SUBSTRING(shipment_id,5) AS UNSIGNED)) AS max_id FROM Shipment WHERE shipment_id REGEXP '^LOAD[0-9]+$'")->fetch_assoc();
  return 'LOAD'.str_pad((string)(((int)($r['max_id']??0))+1),8,'0',STR_PAD_LEFT);
}
try {
 $method=$_SERVER['REQUEST_METHOD'];
 if($method==='GET') {
   if(isset($_GET['lookups'])) {
     $customers=$conn->query("SELECT customer_id,customer_name,account_status,phone_number FROM Customer ORDER BY customer_name")->fetch_all(MYSQLI_ASSOC);
     $drivers=$conn->query("SELECT driver_id,driver_name,employment_status FROM Driver ORDER BY driver_name")->fetch_all(MYSQLI_ASSOC);
     $routes=$conn->query("SELECT route_id,origin_city,destination_city,typical_distance_km FROM Route ORDER BY origin_city,destination_city")->fetch_all(MYSQLI_ASSOC);
     $origins=$conn->query("SELECT DISTINCT origin_city FROM Route ORDER BY origin_city")->fetch_all(MYSQLI_ASSOC);
     respond(['success'=>true,'customers'=>$customers,'drivers'=>$drivers,'routes'=>$routes,'origins'=>$origins]);
   }
   if(isset($_GET['trucks_for_origin'])) {
     $origin=(string)$_GET['trucks_for_origin'];
     $stmt=$conn->prepare("SELECT DISTINCT t.truck_id,t.unit_number,t.model_year,t.fuel_type,t.truck_status FROM Truck t JOIN Shipment s ON s.truck_id=t.truck_id JOIN Route r ON r.route_id=s.route_id WHERE r.origin_city=? ORDER BY t.truck_id");
     $stmt->bind_param('s',$origin); $stmt->execute(); respond(['success'=>true,'data'=>$stmt->get_result()->fetch_all(MYSQLI_ASSOC)]);
   }
   $sql="SELECT s.shipment_id,s.customer_id,c.customer_name,c.account_status,c.phone_number,s.truck_id,t.unit_number,t.model_year,t.fuel_type,t.truck_status,s.driver_id,d.driver_name,d.employment_status,s.route_id,r.origin_city,r.destination_city,r.typical_distance_km,s.shipment_date,s.shipment_type,s.cargo_weight_kg,s.actual_distance_km,s.actual_duration_hours,s.shipment_revenue FROM Shipment s LEFT JOIN Customer c ON c.customer_id=s.customer_id LEFT JOIN Truck t ON t.truck_id=s.truck_id LEFT JOIN Driver d ON d.driver_id=s.driver_id LEFT JOIN Route r ON r.route_id=s.route_id ORDER BY s.shipment_id DESC";
   respond(['success'=>true,'data'=>$conn->query($sql)->fetch_all(MYSQLI_ASSOC)]);
 }
 if($method==='POST' || $method==='PUT') {
   $d=inputData();
   foreach(['customer_id','truck_id','driver_id','route_id','shipment_date'] as $k) if(empty($d[$k])) respond(['success'=>false,'message'=>"Please select or complete {$k}."] ,422);
   // Validate that the selected truck has previously been associated with the selected route's origin city.
   $check=$conn->prepare("SELECT COUNT(*) n FROM Shipment s JOIN Route r ON r.route_id=s.route_id WHERE s.truck_id=? AND r.origin_city=(SELECT origin_city FROM Route WHERE route_id=?)");
   $check->bind_param('ss',$d['truck_id'],$d['route_id']); $check->execute();
   if((int)$check->get_result()->fetch_assoc()['n']===0) respond(['success'=>false,'message'=>'The selected truck is not registered for this origin city.'],422);
   $shipmentDate=$d['shipment_date']; $type=$d['shipment_type']??null; $weight=$d['cargo_weight_kg']??null; $distance=$d['actual_distance_km']??null; $duration=$d['actual_duration_hours']??null; $revenue=$d['shipment_revenue']??null;
   if($method==='POST') {
     $id=nextShipmentId($conn);
     $stmt=$conn->prepare("INSERT INTO Shipment (shipment_id,customer_id,truck_id,driver_id,route_id,shipment_date,shipment_type,cargo_weight_kg,actual_distance_km,actual_duration_hours,shipment_revenue) VALUES (?,?,?,?,?,?,?,?,?,?,?)");
     $stmt->bind_param('sssssssssss',$id,$d['customer_id'],$d['truck_id'],$d['driver_id'],$d['route_id'],$shipmentDate,$type,$weight,$distance,$duration,$revenue); $stmt->execute();
     respond(['success'=>true,'shipment_id'=>$id],201);
   }
   $id=(string)($_GET['id']??''); if($id==='') respond(['success'=>false,'message'=>'Shipment ID is required.'],400);
   $stmt=$conn->prepare("UPDATE Shipment SET customer_id=?,truck_id=?,driver_id=?,route_id=?,shipment_date=?,shipment_type=?,cargo_weight_kg=?,actual_distance_km=?,actual_duration_hours=?,shipment_revenue=? WHERE shipment_id=?");
   $stmt->bind_param('sssssssssss',$d['customer_id'],$d['truck_id'],$d['driver_id'],$d['route_id'],$shipmentDate,$type,$weight,$distance,$duration,$revenue,$id); $stmt->execute(); respond(['success'=>true,'message'=>'Shipment updated.']);
 }
 if($method==='DELETE') {
   if(($_GET['all']??'')==='1') { $conn->query('DELETE FROM Shipment'); respond(['success'=>true,'message'=>'All shipments deleted.']); }
   $id=(string)($_GET['id']??''); if($id==='') respond(['success'=>false,'message'=>'Shipment ID is required.'],400);
   $stmt=$conn->prepare('DELETE FROM Shipment WHERE shipment_id=?'); $stmt->bind_param('s',$id); $stmt->execute(); respond(['success'=>true,'message'=>'Shipment deleted.']);
 }
 header('Allow: GET, POST, PUT, DELETE'); respond(['success'=>false,'message'=>'Method not allowed.'],405);
} catch(Throwable $e) { respond(['success'=>false,'message'=>'Database error: '.$e->getMessage()],500); }
