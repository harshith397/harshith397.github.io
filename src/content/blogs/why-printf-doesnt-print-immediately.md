---
title: "Why Your printf() Doesn't Actually Print Immediately"
date: "2026-12-12"
summary: "How C uses output buffering to avoid expensive OS kernel system calls — and a 3-second experiment that makes it visible."
tags: ["C", "Systems", "Performance"]
draft: false
---

While working with C, I ran into something surprising: **`printf()` doesn't necessarily print to your screen the exact moment it executes.**

Here is why that happens — and why it is actually one of the reasons C stays so fast.

## Why printing is expensive

A user-space program cannot directly draw text onto your console. Only the **OS kernel** has permission to talk to hardware and terminal devices.

That means every time something actually needs to reach the screen, your program has to make a **system call** (`write` on Linux/macOS) into the kernel. Context-switching between user space and kernel space is relatively expensive.

If every single `printf()` triggered a system call immediately, heavy logging or tight loops would crawl.

## How C solves this: Output Buffering

Instead of calling the OS kernel on every `printf()`, C's standard library stores your output inside an in-memory **buffer** first.

For `stdout` attached to a terminal (line-buffered mode), the buffer is typically flushed to the screen only when:

1. **The buffer fills up** (usually around `4 KB` / `4096` bytes).
2. **A newline (`\n`) is encountered** in the output.
3. **You explicitly flush it** with `fflush(stdout)`.
4. **The program exits normally** (or waits on `stdin` input).

> Batching multiple writes into a single system call trades a tiny delay in visibility for massive throughput.

## See it yourself: The 3-second freeze experiment

You can visualize this in seconds. The program below prints a timestamp **without** `\n`, freezes for 3 seconds, and then prints a second timestamp **with** `\n`:

```c
#include <stdio.h>
#include <time.h>
#include <unistd.h> // On Windows, include <windows.h> and use Sleep(3000)

void print_time(const char *label, int add_newline) {
    time_t now = time(NULL);
    struct tm *t = localtime(&now);
    char buf[16];
    strftime(buf, sizeof(buf), "%H:%M:%S", t);

    if (add_newline) {
        printf("%s at %s\n", label, buf);
    } else {
        printf("%s at %s | ", label, buf);
    }
}

int main(void) {
    print_time("1st printf (no \\n)", 0);

    // Freeze execution for 3 seconds
    sleep(3);

    print_time("2nd printf (with \\n)", 1);
    return 0;
}
```

### What you'll observe

1. For the first **3 seconds**, the console stays completely blank.
2. As soon as the second `printf()` runs with `\n`, **both** lines appear at the exact same instant:

```text
1st printf (no \n) at 22:15:01 | 2nd printf (with \n) at 22:15:04
```

Even though the first `printf()` executed at `22:15:01`, it waited inside C's buffer until `22:15:04` when `\n` triggered the flush.

### Try forcing it

Add `fflush(stdout);` right after the first `print_time(...)` call and re-run it — you'll see the first timestamp appear immediately before the 3-second pause.
