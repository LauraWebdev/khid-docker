<template>
    <PageHeader />

    <main>
        <Wrapper class="gap-5">
            <Card v-if="browserImport.active">
                <CardContent :class="`p-6 flex items-center gap-3 ${browserImport.error ? 'text-destructive' : ''}`">
                    <i :class="browserImport.error ? 'ri-error-warning-line' : 'ri-download-cloud-2-line'"></i>
                    <span>{{ browserImport.error || browserImport.status }}</span>
                </CardContent>
            </Card>
            <SoundtrackMetadataForm
                @soundtrack-changed="onSoundtrackChanged"
                @soundtrack-loaded="onSoundtrackLoaded"
                @soundtrack-blocked="browserImportOpen = true"
            />
            <SoundtrackMetadata
                :soundtrack="soundtrack"
                @soundtrack-add-to-queue="onSoundtrackAddToQueue"
            />
            <BrowserImport
                v-model:open="browserImportOpen"
                @album-imported="onAlbumImported"
            />
            <SoundtrackQueue />
        </Wrapper>
    </main>
</template>

<script setup>
import PageHeader from "@/components/PageHeader.vue";
import Wrapper from "@/components/Wrapper.vue";
import {onMounted, reactive, ref} from "vue";
import SoundtrackMetadataForm from "@/components/SoundtrackMetadataForm.vue";
import SoundtrackMetadata from "@/components/SoundtrackMetadata.vue";
import SoundtrackQueue from "@/components/SoundtrackQueue.vue";
import BrowserImport from "@/components/BrowserImport.vue";
import {Card, CardContent} from "@/components/ui/card/index.js";
import getSoundtrackMeta from "@/lib/getSoundtrackMeta.js";
import {listenForBrowserImport} from "@/lib/browserImport.js";
import {API_BASE_URL} from "../env.js";

const soundtrack = ref(null);
const browserImportOpen = ref(false);
const browserImport = reactive({
    active: false,
    status: "",
    error: "",
});

onMounted(() => {
    const params = new URLSearchParams(window.location.search);
    if (!params.has('import')) {
        return;
    }
    window.history.replaceState(null, '', window.location.pathname);

    browserImport.active = true;
    browserImport.status = "Reading the album in your khinsider tab…";

    const listening = listenForBrowserImport({
        onProgress(done, total) {
            browserImport.status = `Reading song pages in your khinsider tab… ${done}/${total}`;
        },
        async onAlbum(imported) {
            await onAlbumImported(imported);
            browserImport.active = false;
        },
        onError(message) {
            browserImport.error = `Browser import failed: ${message}`;
        },
    });

    if (!listening) {
        browserImport.error = "This tab wasn't opened from khinsider, so there's nothing to import. Use the extension or bookmarklet on an album page.";
    }
});

async function onAlbumImported(imported) {
    soundtrack.value = null;
    browserImportOpen.value = false;
    soundtrack.value = await getSoundtrackMeta(imported.slug) || null;
}

function onSoundtrackChanged() {
    soundtrack.value = null;
}

function onSoundtrackLoaded(loadedSoundtrack) {
    soundtrack.value = loadedSoundtrack;
}

async function onSoundtrackAddToQueue(queueItem) {
    soundtrack.value = null;

    let response = await fetch(API_BASE_URL + '/api/queue/add', {
        method: "POST",
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(queueItem)
    });
    let json = response.json();
}
</script>

<style lang="scss" scoped>
main {
    @apply py-10;
}
</style>
