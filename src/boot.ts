if (new URLSearchParams(location.search).has('site')) {
  void import('./site-main')
} else {
  void import('./main')
}
