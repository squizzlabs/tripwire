<?php
// Version
$gitDirectory = __DIR__ . '/.git';
$headFile = $gitDirectory . '/HEAD';
$gitHash = is_readable($headFile) ? trim((string) file_get_contents($headFile)) : '';

if (strpos($gitHash, 'ref: ') === 0) {
	$refFile = $gitDirectory . '/' . substr($gitHash, 5);
	$gitHash = is_readable($refFile) ? trim((string) file_get_contents($refFile)) : '';
}

define('VERSION', preg_match('/^[0-9a-f]{40}$/i', $gitHash) ? substr($gitHash, 0, 7) : 'unknown');
define('VERSION_TAG', 'zz-' . VERSION);

function assetVersion($relativePath) {
	static $versions = array();
	if (isset($versions[$relativePath])) return $versions[$relativePath];

	$path = __DIR__ . '/public/' . ltrim($relativePath, '/');
	if (!is_readable($path)) return VERSION;

	$hash = hash_file('sha256', $path);
	$versions[$relativePath] = $hash ? substr($hash, 0, 12) : VERSION;
	return $versions[$relativePath];
}
