# Kalkulator punktów rekrutacyjnych — specyfikacja 1.3

## Przeliczanie
- Język polski i matematyka z egzaminu ósmoklasisty: wynik procentowy × 0,35.
- Język obcy nowożytny z egzaminu: wynik procentowy × 0,30.
- Oceny na świadectwie: język polski, matematyka, język angielski i informatyka.
- Przelicznik ocen: 6 → 18 pkt, 5 → 17 pkt, 4 → 14 pkt, 3 → 8 pkt, 2 → 2 pkt.
- Szczególne osiągnięcia konkursowe i sportowe: wartość ręczna 0–18 pkt.
- Świadectwo z wyróżnieniem: 7 pkt.
- Aktywność społeczna / wolontariat: 3 pkt.
- Maksymalnie: 200 pkt.

## Dane profilu
- Lista kierunków jest pobierana ze wspólnego magazynu danych używanego przez panel administracyjny i publiczną stronę.
- Profil ukryty w panelu (`visible: false`) nie pojawia się na publicznej liście kalkulatora.
- Jeżeli w panelu wpisano poprawny historyczny próg punktowy (0–200 pkt) wraz z rokiem rekrutacji, kalkulator pokazuje go pod wyborem profilu.
- Po obliczeniu wyniku kalkulator porównuje `wynik / 200` z historycznym progiem. Pokazuje nadwyżkę punktów albo liczbę punktów brakujących do osiągnięcia progu.
- Próg z poprzedniej rekrutacji jest tylko informacją porównawczą; nie jest dodawany do indywidualnie obliczanego wyniku i nie gwarantuje przyjęcia w kolejnym naborze.
- Dwa dodatkowe przedmioty są stałe: język angielski i informatyka. Nie konfiguruje się ich osobno dla profili.

## Ważne
Kalkulator jest orientacyjny. Wartość punktów za osiągnięcia wpisuje kandydat na podstawie dokumentów, a ostateczną punktację ustala komisja rekrutacyjna. Zasady trzeba ponownie sprawdzić przed każdym rokiem naboru.
