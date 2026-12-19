<?php

return [
    'mock' => (bool) env('AI_SERVICE_MOCK', false),
    'url' => env('AI_SERVICE_URL', 'http://localhost:8001'),
    'token' => env('AI_SERVICE_TOKEN'),
    'timeout' => (int) env('AI_SERVICE_TIMEOUT', 200),
];
