<x-layouts.app :title="__('Contact')">
    <section class="split contact">
        <div class="lead">
            <div class="label">{{ __('Contact') }}</div>
            <h1>{{ __('Let’s talk.') }}</h1>
            <p>{{ __('Hiring for an engineering role or planning a project? Share what you’re working on and where you need help.') }}</p>
        </div>
        <div x-data="{ copied: false }">
            <a class="link-row" data-contact href="mailto:ichsanworkthings@gmail.com?subject={{ rawurlencode(__('Full-stack engineering role')) }}"><x-icon name="Users" /> {{ __('Discuss a role') }} <x-icon name="ArrowUpRight" /></a>
            <a class="link-row" data-contact href="mailto:ichsanworkthings@gmail.com?subject={{ rawurlencode(__('Project inquiry')) }}"><x-icon name="Mail" /> {{ __('Discuss a project') }} <x-icon name="ArrowUpRight" /></a>
            <a class="link-row" data-contact href="https://www.linkedin.com/in/ichsan-dwi-nugraha-694a6a114" target="_blank" rel="noopener noreferrer"><x-icon name="BriefcaseBusiness" /> LinkedIn <x-icon name="ArrowUpRight" /></a>
            <p class="select-all" x-ref="email">ichsanworkthings@gmail.com</p>
            <button type="button" data-contact class="action ghost" x-on:click="async () => { try { await navigator.clipboard.writeText($refs.email.textContent); copied = true } catch { window.getSelection().selectAllChildren($refs.email) } }">
                <x-icon name="Copy" /><span role="status" x-text="copied ? @js(__('Copied')) : @js(__('Copy email'))">{{ __('Copy email') }}</span>
            </button>
        </div>
    </section>
</x-layouts.app>
