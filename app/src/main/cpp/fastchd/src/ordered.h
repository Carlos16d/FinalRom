// fastchd - run N independent jobs on a thread pool and hand the results to a consumer strictly in order.
#pragma once
#include <atomic>
#include <condition_variable>
#include <cstdint>
#include <functional>
#include <mutex>
#include <string>
#include <thread>
#include <vector>

namespace fchd {

// produce(index, worker, item) runs on worker threads; consume(index, item) runs on the calling thread, in index order.
// At most `window` items are in flight.  Returns "" or the first error.
template <class Item>
std::string run_ordered(uint32_t n, int threads, uint32_t window, const std::function<std::string(uint32_t, int, Item&)>& produce,
                        const std::function<std::string(uint32_t, Item&)>& consume) {
    if (window < 2) window = 2;
    std::vector<Item> items(window);
    std::vector<int64_t> slot_idx(window, -1);
    std::mutex mu;
    std::condition_variable cv_ready, cv_space;
    std::atomic<uint32_t> next{0};
    uint32_t consumed = 0;
    bool stop = false;
    std::string err;

    auto worker = [&](int w) {
        for (;;) {
            const uint32_t i = next.fetch_add(1);
            if (i >= n) return;
            {
                std::unique_lock<std::mutex> lk(mu);
                cv_space.wait(lk, [&] { return stop || i < consumed + window; });
                if (stop) return;
            }
            Item& it = items[i % window];
            const std::string e = produce(i, w, it);
            {
                std::lock_guard<std::mutex> lk(mu);
                if (!e.empty()) { if (err.empty()) err = e; stop = true; }
                else slot_idx[i % window] = i;
            }
            cv_ready.notify_all();
            if (!e.empty()) { cv_space.notify_all(); return; }
        }
    };
    if (threads < 1) threads = 1;
    std::vector<std::thread> pool;
    for (int t = 0; t < threads; t++) pool.emplace_back(worker, t);

    for (uint32_t i = 0; i < n; i++) {
        {
            std::unique_lock<std::mutex> lk(mu);
            cv_ready.wait(lk, [&] { return stop || slot_idx[i % window] == static_cast<int64_t>(i); });
            if (slot_idx[i % window] != static_cast<int64_t>(i)) break;  // stopped because of an error
        }
        const std::string e = consume(i, items[i % window]);
        {
            std::lock_guard<std::mutex> lk(mu);
            slot_idx[i % window] = -1;
            consumed = i + 1;
            if (!e.empty()) { if (err.empty()) err = e; stop = true; }
        }
        cv_space.notify_all();
        if (!e.empty()) break;
    }
    {
        std::lock_guard<std::mutex> lk(mu);
        if (consumed < n) stop = true;
    }
    cv_space.notify_all();
    for (auto& t : pool) t.join();
    return err;
}

}  // namespace fchd
