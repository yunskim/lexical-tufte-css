# Local filesystem adapter

`FilePostRepository` implements the document revision store.
`FilePublicationStore` implements the blog publication port.
`FileRecoveryStore` stores private editor buffers by post and session.
`FileAssetStore` stores raster images by content hash.

Use a dedicated, host-owned directory on a local filesystem. A process lock
serializes updates to the versioned, checksummed state file. Draft revisions,
published generations and recovery sequences are checked under that lock.
Writes use an exclusive temporary file, file sync and same-directory rename.
A directory-sync failure after a visible replacement is returned as a diagnostic
on the committed result. A write error before replacement leaves the previous
state intact. [Node.js file system API](https://nodejs.org/api/fs.html)

After a crash, an abandoned `.write-lock` can require manual recovery. Stop all
writers, preserve the state file for inspection and verify that no writer holds
the lock before removing its empty directory. The adapter never steals a lock
based on elapsed time. The state file has a 64 MiB encoded limit. Use the
database adapter or a separately coordinated store for multi-host operation
and larger collections.

Post IDs and slugs are reserved case-insensitively and exclude Windows device
names. Slugs accept normalized Unicode letters and digits separated by hyphens.
Draft backups restore through revision CAS. Published snapshots restore through
publication-generation CAS. Deleting a private post removes its catalog entry,
publication history and recovery buffers. Image files remain content-addressed
for other drafts, snapshots and static exports. The host defines retention,
asset pruning and backup schedules.

The package exports server-side storage interfaces. The host supplies access
control, authorization for restore/delete, and trusted directory configuration.
