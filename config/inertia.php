<?php

return [

    /*
    | Server-side rendering is not set up for this site.
    */
    'ssr' => [
        'enabled' => false,
        'url' => 'http://127.0.0.1:13714',
    ],

    /*
    | Page components live in resources/js/pages (lower case), so the
    | testing helpers are pointed there.
    */
    'testing' => [
        'ensure_pages_exist' => true,
        'page_paths' => [
            resource_path('js/pages'),
        ],
        'page_extensions' => [
            'js',
            'jsx',
            'ts',
            'tsx',
        ],
    ],

    'history' => [
        'encrypt' => false,
    ],

];
