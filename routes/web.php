<?php

use App\Http\Controllers\WniSimulatorController;
use App\Http\Middleware\EnsureWniSimulatorEnabled;
use App\Http\Middleware\SessionStack;
use App\Models\Setting;
use Illuminate\Support\Facades\Route;

Route::get('/', App\Livewire\Home::class)->name('home');
Route::get('/p/{slug}', App\Livewire\Page::class)->name('page.show');



Route::view('profile', 'profile')
    ->middleware(['auth'])
    ->name('profile');
Route::middleware(['auth', 'verified', 'role:super-admin'])->prefix('admin')->name('admin.')->group(function () {
    Route::get('/dashboard', App\Livewire\Admin\Dashboard::class)->name('dashboard');
    
    // Portfolio
    Route::get('/portfolios', App\Livewire\Admin\Portfolio\Index::class)->name('portfolios.index');
    Route::get('/portfolios/create', App\Livewire\Admin\Portfolio\Form::class)->name('portfolios.create');
    Route::get('/portfolios/{portfolio}/edit', App\Livewire\Admin\Portfolio\Form::class)->name('portfolios.edit');

    // Services
    Route::get('/services', App\Livewire\Admin\Service\Index::class)->name('services.index');
    Route::get('/services/create', App\Livewire\Admin\Service\Form::class)->name('services.create');
    Route::get('/services/{service}/edit', App\Livewire\Admin\Service\Form::class)->name('services.edit');

    // Settings
    Route::get('/settings', App\Livewire\Admin\Setting\Index::class)->name('settings.index');

    // Menus
    Route::get('/menus', App\Livewire\Admin\Menu\Index::class)->name('menus.index');
    Route::get('/menus/{menu}/builder', App\Livewire\Admin\Menu\Builder::class)->name('menus.builder');

    // Pages
    Route::get('/pages', App\Livewire\Admin\Page\Index::class)->name('pages.index');
    Route::get('/pages/create', App\Livewire\Admin\Page\Form::class)->name('pages.create');
    Route::get('/pages/{page}/edit', App\Livewire\Admin\Page\Form::class)->name('pages.edit');

    // Access Control
    Route::get('/users', App\Livewire\Admin\User\Index::class)->name('users.index');
    Route::get('/users/create', App\Livewire\Admin\User\Form::class)->name('users.create');
    Route::get('/users/{user}/edit', App\Livewire\Admin\User\Form::class)->name('users.edit');

    Route::get('/roles', App\Livewire\Admin\Role\Index::class)->name('roles.index');
    Route::get('/roles/create', App\Livewire\Admin\Role\Form::class)->name('roles.create');
    Route::get('/roles/{role}/edit', App\Livewire\Admin\Role\Form::class)->name('roles.edit');

    Route::get('/permissions', App\Livewire\Admin\Permission\Index::class)->name('permissions.index');

    // Blog
    Route::get('/posts', App\Livewire\Admin\Blog\Index::class)->name('blog.index');
    Route::get('/posts/create', App\Livewire\Admin\Blog\CreateEdit::class)->name('blog.create');
    Route::get('/posts/{id}/edit', App\Livewire\Admin\Blog\CreateEdit::class)->name('blog.edit');
});

Route::get('/blog', App\Livewire\Public\Blog\Index::class)->name('blog.index');
Route::get('/blog/{slug}', App\Livewire\Public\Blog\Show::class)->name('blog.show');

// New Portal Pages
Route::get('/about', App\Livewire\Public\About::class)->name('about');
Route::get('/services', App\Livewire\Public\Services\Index::class)->name('services.index');
Route::view('/contact', 'contact')->name('contact');

Route::post('/engagement/{event}/{tool}', function (string $event, string $tool) {
    abort_unless(($event === 'contact' && $tool === 'site')
        || ($event === 'sample' && isset(App\Models\Portfolio::LAB_TOOLS[$tool])), 404);
    App\Models\Engagement::count($event, $tool);
    return response()->noContent();
})->middleware('throttle:30,1,engagement')->name('engagement');

Route::get('/portfolio', App\Livewire\Public\Portfolio\Index::class)->name('portfolio.index');
Route::get('/portfolio/{slug}', App\Livewire\Public\Portfolio\Show::class)->name('portfolio.show');

Route::get('/ai-lab', App\Livewire\Public\AiLab\Index::class)->name('ai-lab.index');
Route::get('/ai-lab/{slug}', App\Livewire\Public\AiLab\Show::class)->name('ai-lab.show');

// Browser games: static files in public/games, listed in config/games.php
// and switched on or off in Admin > Settings.
Route::middleware('route.enabled:games')->group(function () {
    Route::get('/games', fn () => view('games.index', [
        'games' => config('games'),
        'wniSimulatorEnabled' => Setting::routeEnabled('wni-simulator'),
    ]))->name('games.index');

    Route::get('/games/{slug}.html', App\Http\Controllers\GameFileController::class)
        ->withoutMiddleware(App\Http\Middleware\SessionStack::ALL)
        ->name('games.file');

    Route::get('/games/{slug}', function (string $slug) {
        $games = config('games');
        abort_unless(isset($games[$slug]), 404);

        return view('games.play', ['slug' => $slug, ...$games[$slug]]);
    })->name('games.play');
});

Route::prefix('wni-simulator')
    ->middleware(EnsureWniSimulatorEnabled::class)
    ->withoutMiddleware(SessionStack::ALL)
    ->group(function () {
        Route::get('/_queue/client.js', [WniSimulatorController::class, 'client']);
        Route::post('/_queue/join', [WniSimulatorController::class, 'join']);
        Route::post('/_queue/heartbeat', [WniSimulatorController::class, 'heartbeat']);
        Route::get('/{path?}', WniSimulatorController::class)->where('path', '.*');
    });

// POST handoff: consumes grant, mints a 60-second audience-bound code, redirects
// to the app callback with ?code=... (no grant token in URL).
Route::post('/ai-lab/auth', [App\Http\Controllers\Auth\AiLabAuthController::class, 'handoff'])->middleware('throttle:20,1,lab-handoff')->name('ai-lab.auth');

// Legacy GET route kept so existing Blade links return 405→show instead of leaking
// a token. The token param is ignored and the user lands on the project page.
Route::get('/ai-lab/auth/{token}', function () {
    return redirect()->route('ai-lab.index');
})->name('ai-lab.auth.legacy');

// Fallback for Shared Hosting (cPanel) where symlink() is disabled
// OWASP: Path traversal prevention - ensure path stays within storage/app/public
Route::get('storage/{path}', function (string $path) {
    $basePath = realpath(storage_path('app/public'));
    if ($basePath === false || ! is_dir($basePath)) {
        abort(404);
    }
    $filePath = realpath(storage_path('app/public/' . $path));
    if ($filePath === false || ! str_starts_with($filePath, $basePath.DIRECTORY_SEPARATOR) || ! is_file($filePath)) {
        abort(404);
    }
    return response()->file($filePath, ['X-Content-Type-Options' => 'nosniff']);
})->where('path', '.*')->withoutMiddleware(App\Http\Middleware\SessionStack::ALL);

require __DIR__.'/auth.php';
