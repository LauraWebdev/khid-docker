<template>
    <Card>
        <CardContent class="p-6 flex flex-col gap-2">
            <div class="flex gap-2">
                <Input
                    v-model="urlOrSlug"
                    placeholder="Enter URL or album ID"
                    :disabled="isLoading"
                />
                <Button
                    @click="loadAlbum"
                    :disabled="isLoading"
                >
                    <span>Load Album</span>
                </Button>
            </div>
            <p class="text-sm text-destructive" v-if="errorMessage">{{ errorMessage }}</p>
        </CardContent>
    </Card>
</template>

<script setup>
import {Card, CardContent} from "@/components/ui/card/index.js";
import {Button} from "@/components/ui/button/index.js";
import {Input} from "@/components/ui/input/index.js";
import getSoundtrackMeta, {KhinsiderBlockedError} from "@/lib/getSoundtrackMeta";
import {ref} from "vue";

const emit = defineEmits([
    'soundtrackChanged',
    'soundtrackLoaded',
    'soundtrackBlocked'
]);

const urlOrSlug = ref("");
const isLoading = ref(false);
const errorMessage = ref("");

async function loadAlbum() {
    isLoading.value = true;
    errorMessage.value = "";
    emit('soundtrackChanged', urlOrSlug.value);

    try {
        let soundtrack = await getSoundtrackMeta(urlOrSlug.value);
        if (!soundtrack) {
            errorMessage.value = "Album not found.";
        }
        emit('soundtrackLoaded', soundtrack || null);
    } catch(err) {
        console.error(err);
        if (err instanceof KhinsiderBlockedError) {
            errorMessage.value = "khinsider blocks the KHID server. Send this album from your browser with the extension or bookmarklet below.";
            emit('soundtrackBlocked');
        } else {
            errorMessage.value = "Couldn't load the album.";
        }
    }
    isLoading.value = false;
}
</script>