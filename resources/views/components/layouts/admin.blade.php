@php
    $groups = [
        'Overview' => ['dashboard'=>['Dashboard','LayoutDashboard','dashboard']],
        'Content' => [
            'portfolios'=>['Portfolios','FolderOpen','portfolios'],
            'blog'=>['Blog Posts','FilePenLine','blogs'],
            'services'=>['Services','Layers','services'],
            'pages'=>['Pages','FileText','pages'],
            'menus'=>['Menus','ListChecks','menus'],
            'settings'=>['Settings','Settings','settings'],
        ],
        'Access' => [
            'users'=>['Users','Users','users'],
            'roles'=>['Roles','UserRound','roles'],
            'permissions'=>['Permissions','LockKeyhole','permissions'],
        ]
    ];
    $module = explode('.', request()->route()->getName())[1] ?? '';
    $heading = $title ?? (collect($groups)->collapse()->get($module)[0] ?? 'Dashboard');
@endphp
<!DOCTYPE html>
<html data-template="{{ config('app.template_type') }}" lang="{{ app()->getLocale() }}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <title>{{ __($heading) }} · Ichsan Dwi Nugraha</title>
    <link rel="icon" type="image/svg+xml" href="{{ asset('editorial/mark-'.config('app.template_type').'.svg') }}">
    @vite(['resources/css/app.css', 'resources/js/app.js'])
</head>
<body class="studio" x-data="{ open: false }" x-on:resize.window="if (innerWidth > 1000) open = false" x-on:keydown.escape.window="if(open){ open=false; $refs.toggle.focus() }">
    <a class="studio-skip" href="#main">{{ __('Skip to content') }}</a>
    <aside class="studio-nav" id="studio-nav" x-trap.inert.noscroll="open" x-bind:class="{open}" x-on:click.outside="if(!$refs.toggle.contains($event.target)) open=false">
        <div class="studio-logo"><x-brand />
            <button class="studio-close" x-on:click="open=false" type="button" aria-label="{{ __('Close menu') }}"><x-icon name="X" size="22" /></button>
        </div>
        <nav aria-label="{{ __('Content management') }}">
            @foreach($groups as $category=>$links)
                <p>{{ __($category) }}</p>
                @foreach($links as $key=>[$label,$icon,$permission])
                    @can('view_'.$permission)
                        <a href="{{ route('admin.'.$key.($key === 'dashboard' ? '' : '.index')) }}" wire:navigate
                            @if($module === $key) aria-current="page" @endif>
                            <x-icon :name="$icon" /> {{ __($label) }}
                        </a>
                    @endcan
                @endforeach
            @endforeach
            <a href="{{ route('home') }}"><x-icon name="ArrowUpRight" /> {{ __('View site') }}</a>
        </nav>
    </aside>
    <div class="studio-body">
        <header class="studio-bar">
            <button type="button" class="studio-toggle" x-ref="toggle" aria-controls="studio-nav" x-bind:aria-expanded="open" aria-label="{{ __('Toggle menu') }}" x-on:click="open=true">
                <x-icon name="Menu" size="24" />
            </button>
            <span>{{ __($heading) }}</span>
            <livewire:language-switch />
            <a href="{{ route('profile') }}" aria-label="{{ __('Profile') }}"><x-icon name="UserRound" /><span class="hidden lg:inline">{{ auth()->user()->name }}</span></a>
            <form method="POST" action="{{ route('logout') }}">@csrf
                <button aria-label="{{ __('Sign Out') }}"><x-icon name="LogOut" /><span class="hidden md:inline">{{ __('Sign Out') }}</span></button>
            </form>
        </header>
        <main id="main" tabindex="-1">
            @foreach(['error','notify','success'] as $message)
                @if(session($message) && ($message !== 'success' || !in_array($module,['menus','services'])))
                    <p class="studio-panel mb-6" role="status">{{ __(session($message)) }}</p>
                @endif
            @endforeach
            {{ $slot }}
        </main>
    </div>
</body>
</html>
