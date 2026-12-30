from pathlib import Path
import zipfile,json
root=Path(__file__).parent
src=root/'src'
def read(n):return (src/n).read_text()
for version in (4,3):
    route='extension/justonecx/module/justonecx' if version==4 else 'extension/module/justonecx'
    policy="dirname(__DIR__,3).'/system/library/justonecx/policy.php'" if version==4 else "DIR_SYSTEM.'library/justonecx/policy.php'"
    class4=lambda t: '<?php' if False else 'namespace Opencart\\'+t+'\\Controller\\Extension\\Justonecx\\Module;\nclass Justonecx extends \\Opencart\\System\\Engine\\Controller {'
    class3='class ControllerExtensionModuleJustonecx extends Controller {'
    asset='extension/justonecx/catalog/view/justonecx/' if version==4 else 'catalog/view/javascript/justonecx/'
    action=route+'.headerAfter' if version==4 else route+'/headerAfter'
    event="$this->model_setting_event->addEvent("+("['code'=>'justonecx_header','description'=>'JustOneCX guest header','trigger'=>'catalog/controller/common/header/after','action'=>'"+action+"','status'=>1,'sort_order'=>100]" if version==4 else "'justonecx_header','catalog/controller/common/header/after','"+action+"',1,100")+");"
    save="""public function save(): void { $error = $this->persist(); $this->response->addHeader('Content-Type: application/json'); $this->response->setOutput(json_encode($error ? ['error'=>$error] : ['success'=>'JustOneCX settings saved.'])); }""" if version==4 else ''
    post="" if version==4 else """if (($this->request->server['REQUEST_METHOD'] ?? '') === 'POST') { $data['error_warning'] = $this->persist(); if (!$data['error_warning']) { $this->session->data['success']='JustOneCX settings saved.'; $this->response->redirect($data['back']); return; } }"""
    admin=read('admin.php').replace('__CLASS__',class4('Admin') if version==4 else class3).replace('__POLICY__',policy).replace('__ROUTE__',route).replace('__SAVEROUTE__',route+'.save' if version==4 else route).replace('__POST__',post).replace('__SAVE__',save).replace('__EVENT__',event).replace('__INSTALLPERMISSION__','extension/module' if version==4 else 'extension/extension/module')
    catalog=read('catalog.php').replace('__CLASS__',class4('Catalog') if version==4 else class3).replace('__METHOD__','headerAfter').replace('__POLICY__',policy).replace('__ASSET__',asset)
    prefix='' if version==4 else 'upload/'
    ctrl='module/justonecx.php' if version==4 else 'extension/module/justonecx.php'
    twig=read('form.twig').replace('__AJAX__','data-oc-toggle="ajax"' if version==4 else '')
    files={
        'admin/controller/'+ctrl:admin,'catalog/controller/'+ctrl:catalog,
        'admin/language/en-gb/'+ctrl:"<?php\n/* SPDX-License-Identifier: GPL-3.0-or-later */\n$_['heading_title'] = 'JustOneCX';\n",
        'admin/view/template/'+ctrl.replace('.php','.twig'):twig,'system/library/justonecx/policy.php':read('policy.php'),
        ('catalog/view/justonecx/' if version==4 else asset)+'adapter.js':read('adapter.js'),
        ('catalog/view/justonecx/' if version==4 else asset)+'consent.css':read('consent.css'),
    }
    dist=root/'dist'/f'opencart{version}'/'justonecx.ocmod.zip'
    with zipfile.ZipFile(dist,'w',zipfile.ZIP_DEFLATED) as z:
        if version==4: files['install.json']=json.dumps({'name':'JustOneCX','version':'1.0.0','author':'JustOneCX','link':'https://justonecx.com'},indent=2)
        for name,body in sorted(files.items()): z.writestr(zipfile.ZipInfo(prefix+name,(2026,12,30,0,0,0)),body,compress_type=zipfile.ZIP_DEFLATED)
        for name in ('LICENSE','README.md'):
            if (root/name).exists(): z.writestr(zipfile.ZipInfo(name,(2026,12,30,0,0,0)),(root/name).read_bytes(),compress_type=zipfile.ZIP_DEFLATED)
    print(dist)
