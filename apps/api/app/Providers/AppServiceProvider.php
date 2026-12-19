<?php

namespace App\Providers;

use App\Contracts\AiService;
use App\Services\Ai\HttpAiService;
use App\Services\Ai\MockAiService;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->bind(AiService::class, fn () => config('ai.mock')
            ? new MockAiService
            : new HttpAiService((string) config('ai.url'), (string) config('ai.token'), config('ai.timeout')));
    }

    public function boot(): void
    {
        RateLimiter::for('api', fn (Request $request) => Limit::perMinute(120)->by($request->user()?->id ?: $request->ip()));
        RateLimiter::for('auth', fn (Request $request) => Limit::perMinute(10)->by($request->ip()));
        RateLimiter::for('ai', fn (Request $request) => Limit::perMinute(10)->by($request->user()->id));
    }
}
