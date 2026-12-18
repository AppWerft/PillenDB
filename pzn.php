<?php

header('Content-Type: application/json; charset=utf-8');

// --------------------------------------------------
// PZN prüfen
// --------------------------------------------------

$pzn = $_GET['pzn'] ?? '';

if (!preg_match('/^\d{8}$/', $pzn)) {
    http_response_code(400);
    echo json_encode(['error' => 'Ungültige PZN']);
    exit;
}   

// --------------------------------------------------
// Cache prüfen
// --------------------------------------------------
$useCache = !isset($_GET['nocache']) || $_GET['nocache'] !== '1';


$cacheDir = __DIR__ . '/cache/';
$cacheFile = $cacheDir . $pzn . '.json';

if ($useCache && file_exists($cacheFile)) {
    readfile($cacheFile);
    exit;
}

// --------------------------------------------------
// Medizinfuchs abfragen
// --------------------------------------------------

$url = 'https://www.medizinfuchs.de/?' . http_build_query([
    'params' => [
        'search' => $pzn,
        'search_cat' => 1
    ]
]);
echo $url;

$ch = curl_init($url);

curl_setopt_array($ch, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_FOLLOWLOCATION => true,
    CURLOPT_MAXREDIRS => 5,
    CURLOPT_TIMEOUT => 15,
    CURLOPT_USERAGENT => 'Mozilla/5.0 PillenDB',
]);

$html = curl_exec($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
$error = curl_error($ch);

curl_close($ch);

if ($html === false || $httpCode !== 200) {
    http_response_code(502);
    echo json_encode([
        'error' => 'Medizinfuchs-Abfrage fehlgeschlagen',
        'details' => $error ?: "HTTP-Status: $httpCode"
    ]);
    exit;
}

// --------------------------------------------------
// Produktnamen auslesen
// --------------------------------------------------

$doc = new DOMDocument();

libxml_use_internal_errors(true);
$doc->loadHTML($html);
libxml_clear_errors();

$xpath = new DOMXPath($doc);

$nameNode = $xpath->query(
    "//meta[@name='title']/@content"
)->item(0);

$name = trim($nameNode?->nodeValue ?? '');

if ($name === '') {
    http_response_code(404);
    echo json_encode([
        'error' => 'Kein Produkt zur PZN gefunden',
        'pzn' => $pzn
    ]);
    exit;
}

// --------------------------------------------------
// Ergebnis erzeugen
// --------------------------------------------------

$result = [
    'pzn' => $pzn,
    'name' => $name
];

$json = json_encode(
    $result,
    JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT
);

// --------------------------------------------------
// Im Cache speichern
// --------------------------------------------------

// --------------------------------------------------
// Im Cache speichern
// --------------------------------------------------

if ($useCache) {
    if (!is_dir($cacheDir)) {
        mkdir($cacheDir, 0755, true);
    }

    file_put_contents($cacheFile, $json);
}

// --------------------------------------------------
// Ergebnis zurückgeben
// --------------------------------------------------

echo $json;
