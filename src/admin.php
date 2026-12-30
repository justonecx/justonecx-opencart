<?php
/* SPDX-License-Identifier: GPL-3.0-or-later */
__CLASS__
    private function fields(): array {
        require_once __POLICY__;
        $fields = [];
        foreach (\JustOneCXPolicy::keys() as $key) $fields['module_justonecx_'.$key] = $this->config->get('module_justonecx_'.$key) ?? ($key === 'status' ? '0' : ($key === 'mode' ? 'manual' : ''));
        return $fields;
    }
    public function index() {
        $this->load->language('__ROUTE__');
        $this->document->setTitle('JustOneCX');
        $data = $this->fields();
        $data['back'] = $this->url->link('marketplace/extension','user_token='.$this->session->data['user_token'].'&type=module',true);
        $data['save'] = $this->url->link('__SAVEROUTE__','user_token='.$this->session->data['user_token'],true);
        $data['error_warning'] = '';
        __POST__
        $data['header'] = $this->load->controller('common/header');
        $data['column_left'] = $this->load->controller('common/column_left');
        $data['footer'] = $this->load->controller('common/footer');
        $this->response->setOutput($this->load->view('__ROUTE__',$data));
    }
    private function persist(): string {
        require_once __POLICY__;
        if (!$this->user->hasPermission('modify','__ROUTE__') || ($this->request->server['REQUEST_METHOD'] ?? '') !== 'POST') return 'Permission denied.';
        $parsed = \JustOneCXPolicy::parse($this->request->post);
        if (!$parsed) return 'Invalid settings. Enabled mode requires a valid public workspace key, exact lowercase HTTPS host and 1–50 safe public paths.';
        $this->load->model('setting/setting');
        $this->model_setting_setting->editSetting('module_justonecx', \JustOneCXPolicy::normalize($parsed));
        return '';
    }
    __SAVE__
    public function install() {
        if (!$this->user->hasPermission('modify','__INSTALLPERMISSION__')) return;
        $this->load->model('setting/event');
        $this->model_setting_event->deleteEventByCode('justonecx_header');
        __EVENT__
        $this->load->model('setting/setting');
        $this->model_setting_setting->editSetting('module_justonecx',['module_justonecx_status'=>0,'module_justonecx_mode'=>'manual','module_justonecx_public_key'=>'','module_justonecx_allowed_host'=>'','module_justonecx_allowed_paths'=>'']);
    }
    public function uninstall() {
        if (!$this->user->hasPermission('modify','__INSTALLPERMISSION__')) return;
        $this->load->model('setting/event');
        $this->model_setting_event->deleteEventByCode('justonecx_header');
        $this->load->model('setting/setting');
        $this->model_setting_setting->deleteSetting('module_justonecx');
    }
}
