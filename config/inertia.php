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
    | Page components live in resources/js/pages (lower case). Inertia 3
    | reads these paths for page checks; the testing helpers make sure every
    | rendered page exists.
    */
    'pages' => [
        'ensure_pages_exist' => false,
        'paths' => [
            resource_path('js/pages'),
        ],
        'extensions' => [
            'js',
            'jsx',
            'ts',
            'tsx',
        ],
    ],

    'testing' => [
        'ensure_pages_exist' => true,
    ],

    'history' => [
        'encrypt' => false,
    ],

];
