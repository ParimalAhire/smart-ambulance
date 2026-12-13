# Sample data (all fictional)

Area: Alandi and Pune side. Start map at 18.677, 73.897.

## People
| Role | Name | Demo phone |
|---|---|---|
| Caller | Asha | 90000 00001 |
| Driver | Ravi | 90000 00002 |
| Dispatcher | Meera | 90000 00003 |
| Hospital staff | Nitin | 90000 00004 |
| Family | Sunita | 90000 00005 |

Dispatcher call button: 90000 00099 (demo number). OTP: any 6 digits.

## Ambulances
| Vehicle | Driver | State | Offset from centre (lat, lng) |
|---|---|---|---|
| MH-14-AB-1001 | Ravi | Available | +0.008, -0.006 |
| MH-14-AB-1002 | Imran | Available | -0.015, +0.012 |
| MH-14-AB-1003 | Kiran | On trip | +0.020, +0.018 |
| MH-14-AB-1004 | Sachin | Unavailable | -0.022, -0.020 |

## Hospitals
| Name | Free beds | Facilities | Offset | Updated |
|---|---|---|---|---|
| Sample City Hospital | 5 | Emergency, ICU, Trauma | +0.025, -0.015 | 4 min ago |
| Sample Heart Centre | 2 | Emergency, ICU, Cardiac | -0.030, +0.020 | 12 min ago |
| Sample Maternity Hospital | 3 | Emergency, Maternity | +0.012, +0.030 | 45 min ago (amber) |
| Sample General Hospital | 0 | Emergency | -0.010, -0.028 | 8 min ago |

## Starting queue (for the dispatcher view)
Three requests: a breathing request waiting 40 s, an accident on trip with MH-14-AB-1003, and one pregnancy request accepted. Include eight log entries that match them. A "Reset demo" button on the start page restores this.
