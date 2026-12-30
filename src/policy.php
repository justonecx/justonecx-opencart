<?php
/* SPDX-License-Identifier: GPL-3.0-or-later */
final class JustOneCXPolicy {
    private const PREFIX = 'module_justonecx_';
    public static function validHost($host): bool {
        return is_string($host) && strlen($host) <= 253 && preg_match('/^(?=.+\.[a-z]{2,63}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/D', $host) === 1;
    }
    public static function validPath($path): bool {
        return is_string($path) && strlen($path) <= 200 && preg_match('#^/(?:[a-z0-9_-]+/)*[a-z0-9_-]*$#D', $path) === 1
            && !preg_match('#(?:^|/)(?:admin|account|auth|login|logout|register|checkout|cart|payment|order|orders|wishlist|compare|search|contact|return|returns|affiliate|api|download|downloads|password|reset|token|private|customer|customers)(?:[-_/]|$)#i', $path);
    }
    public static function parse(array $input): ?array {
        $status = $input[self::PREFIX.'status'] ?? '0';
        $mode = $input[self::PREFIX.'mode'] ?? 'manual';
        $key = $input[self::PREFIX.'public_key'] ?? '';
        $host = $input[self::PREFIX.'allowed_host'] ?? '';
        $raw = $input[self::PREFIX.'allowed_paths'] ?? '';
        if (!in_array($status, [0,1,'0','1'], true) || !in_array($mode, ['manual','cmp'], true) || !is_string($key) || !is_string($host) || !is_string($raw) || strlen($raw)>10000) return null;
        $paths = array_values(array_unique(array_filter(array_map('trim', preg_split('/\R/', $raw)), 'strlen')));
        if (count($paths)>50 || array_filter($paths, function($path){return !self::validPath($path);})) return null;
        if (($key !== '' && !preg_match('/^pk_[A-Za-z0-9_-]{32}$/D', $key)) || ($host !== '' && !self::validHost($host))) return null;
        if ((string)$status === '1' && ($key === '' || $host === '' || !$paths)) return null;
        return ['status'=>(int)$status,'mode'=>$mode,'publicKey'=>$key,'host'=>$host,'paths'=>$paths];
    }
    public static function eligible(array $settings, array $server, string $route, bool $logged, bool $cart, int $store): ?array {
        $parsed = self::parse($settings);
        if (!$parsed || !$parsed['status'] || $logged || $cart || $store !== 0 || !in_array($route,['common/home','information/information','product/category','product/product'],true)
            || !in_array($server['HTTPS'] ?? '', [true,'on','1'], true) || (string)($server['SERVER_PORT'] ?? '') !== '443'
            || ($server['REQUEST_METHOD'] ?? '') !== 'GET' || ($server['HTTP_HOST'] ?? '') !== $parsed['host']
            || !in_array($server['REQUEST_URI'] ?? '', $parsed['paths'], true)) return null;
        $script = $server['SCRIPT_NAME'] ?? '';
        if (!is_string($script) || !preg_match('#^/(?:[a-zA-Z0-9_-]+/)*index\.php$#D', $script)) return null;
        unset($parsed['status']);
        $parsed['base'] = substr($script,0,-strlen('index.php'));
        return $parsed;
    }
    public static function keys(): array {
        return ['status','mode','public_key','allowed_host','allowed_paths'];
    }
    public static function normalize(array $parsed): array {
        return ['module_justonecx_status'=>$parsed['status'],'module_justonecx_mode'=>$parsed['mode'],'module_justonecx_public_key'=>$parsed['publicKey'],'module_justonecx_allowed_host'=>$parsed['host'],'module_justonecx_allowed_paths'=>implode("\n",$parsed['paths'])];
    }
}
