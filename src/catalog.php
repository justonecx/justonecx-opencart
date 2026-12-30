<?php
/* SPDX-License-Identifier: GPL-3.0-or-later */
__CLASS__
    public function __METHOD__(&$route, &$args, &$output) {
        require_once __POLICY__;
        if (!is_string($output) || !$this->config->get('module_justonecx_status')) return;
        $settings = [];
        foreach (\JustOneCXPolicy::keys() as $key) $settings['module_justonecx_'.$key] = $this->config->get('module_justonecx_'.$key);
        $current = $this->request->get['route'] ?? 'common/home';
        if (!is_string($current)) return;
        $config = \JustOneCXPolicy::eligible($settings, $_SERVER, $current, (bool)$this->customer->isLogged(), (bool)$this->cart->hasProducts(), (int)$this->config->get('config_store_id'));
        if (!$config || substr_count(strtolower($output), '</head>') !== 1 || strpos($output, 'data-jcx-config=') !== false) return;
        if ($current !== 'common/home') {
            $parts = ['information/information'=>['information','information_id','getInformation'], 'product/product'=>['product','product_id','getProduct'], 'product/category'=>['category','path','getCategory']];
            if (!isset($parts[$current])) return;
            [$model,$param,$method] = $parts[$current];
            $id = $this->request->get[$param] ?? '';
            if (!is_scalar($id) || !preg_match('/^[0-9]+(?:_[0-9]+)*$/D',(string)$id)) return;
            $path = explode('_',(string)$id);
            $this->load->model('catalog/'.$model);
            if (!$this->{'model_catalog_'.$model}->{$method}((int)end($path))) return;
        }
        $base = $config['base']; unset($config['base']);
        $json = json_encode($config);
        if ($json === false) return;
        $asset = $base.'__ASSET__';
        $html = '<link rel="stylesheet" href="'.$asset.'consent.css"><script defer src="'.$asset.'adapter.js" data-jcx-config="'.htmlspecialchars($json,ENT_QUOTES|ENT_SUBSTITUTE,'UTF-8').'"></script>';
        $output = str_ireplace('</head>', $html.'</head>', $output);
        $this->response->addHeader('Cache-Control: private, no-store, max-age=0');
    }
}
